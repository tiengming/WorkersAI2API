import { inferenceHeaders, runInference } from './inference.js';
import { json, RequestError } from '../utils.js';

function bytesToBase64(bytes) {
	let binary = '';
	const chunk = 0x8000;
	for (let index = 0; index < bytes.length; index += chunk) {
		binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
	}
	return btoa(binary);
}

function base64ToBytes(value) {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return bytes;
}

function audioExtension(contentType) {
	const type = String(contentType || '').toLowerCase();
	if (type.includes('mpeg') || type.includes('mp3')) return 'mp3';
	if (type.includes('wav')) return 'wav';
	if (type.includes('ogg')) return 'ogg';
	if (type.includes('opus')) return 'opus';
	if (type.includes('flac')) return 'flac';
	if (type.includes('aac')) return 'aac';
	if (type.includes('pcm')) return 'pcm';
	return 'mp3';
}

export async function handleTranscription(request, env, ctx, model) {
	let form;
	try {
		form = await request.formData();
	} catch {
		throw new RequestError('Expected multipart/form-data with an audio "file" field.', { status: 400, code: 'invalid_form_data' });
	}
	const file = form.get('file');
	if (!file || typeof file.arrayBuffer !== 'function') {
		throw new RequestError('file is required', { status: 400, code: 'missing_file', param: 'file' });
	}
	if (file.size > 25 * 1024 * 1024) {
		throw new RequestError('Audio file is larger than the 25 MB limit.', { status: 413, code: 'request_too_large' });
	}

	const modelId = String(model.id || '').toLowerCase();
	if (modelId.includes('deepgram/flux')) {
		throw new RequestError(
			`Model "${model.id}" is a realtime WebSocket-only speech model and cannot be called through /v1/audio/transcriptions. Use @cf/deepgram/nova-3 or @cf/openai/whisper-large-v3-turbo for HTTP transcription.`,
			{ status: 400, code: 'streaming_only_model' },
		);
	}

	const language = form.get('language');
	const prompt = form.get('prompt');
	const responseFormat = form.get('response_format') || 'json';
	const task = form.get('task');
	const bytes = new Uint8Array(await file.arrayBuffer());
	const mediaType = file.type || 'audio/mpeg';

	let body = {};
	let rawBody = null;
	let contentType = 'application/json';
	let query = null;

	if (/whisper-large/.test(modelId)) {
		// whisper-large-v3-turbo via REST expects JSON with base64 audio.
		body = { audio: bytesToBase64(bytes) };
		if (task === 'translate' || task === 'transcribe') body.task = task;
		if (language) body.language = String(language);
		if (prompt) body.initial_prompt = String(prompt);
		if (form.get('vad_filter') === 'true') body.vad_filter = true;
		rawBody = JSON.stringify(body);
		contentType = 'application/json';
	} else {
		// Basic Whisper and Deepgram Nova-3 accept raw binary audio via REST.
		rawBody = bytes;
		contentType = mediaType;
		if (modelId.includes('deepgram/nova')) {
			query = { smart_format: 'true', punctuate: 'true' };
			if (language) query.language = String(language);
			if (form.get('detect_language') === 'true') query.detect_language = 'true';
		}
	}

	const result = await runInference(request, env, ctx, {
		model,
		task: 'transcription',
		body,
		endpoint: 'native',
		rawBody,
		contentType,
		query,
	});

	const upstreamType = (result.response.headers.get('Content-Type') || '').toLowerCase();
	let data;
	if (upstreamType.includes('json')) {
		data = await result.response.json();
	} else {
		data = { text: await result.response.text() };
	}

	const output = data?.result ?? data ?? {};
	const alt = output?.results?.channels?.[0]?.alternatives?.[0] || null;
	const text = output?.text ?? alt?.transcript ?? (typeof output === 'string' ? output : '') ?? '';
	const vtt = output?.vtt || '';
	const detectedLanguage = output?.transcription_info?.language
		|| output?.language
		|| language
		|| alt?.languages?.[0]
		|| null;
	const duration = output?.transcription_info?.duration ?? output?.metadata?.duration ?? null;
	const segments = output?.segments || null;
	const words = output?.words || (Array.isArray(alt?.words)
		? alt.words.map((word) => ({
			word: word.punctuated_word || word.word,
			start: word.start,
			end: word.end,
			confidence: word.confidence,
		}))
		: null);

	await result.settle(result.estimate, null);

	const headers = inferenceHeaders(result, { 'Content-Type': 'application/json; charset=utf-8' });
	if (responseFormat === 'text') {
		headers.set('Content-Type', 'text/plain; charset=utf-8');
		return new Response(text, { headers });
	}
	if (responseFormat === 'vtt') {
		headers.set('Content-Type', 'text/vtt; charset=utf-8');
		return new Response(vtt || text, { headers });
	}
	if (responseFormat === 'srt') {
		headers.set('Content-Type', 'application/x-subrip; charset=utf-8');
		return new Response(vtt ? vttToSrt(vtt) : text, { headers });
	}
	if (responseFormat === 'verbose_json') {
		return json({
			task: task === 'translate' ? 'translate' : 'transcribe',
			language: detectedLanguage,
			duration,
			text,
			segments,
			words,
		}, { headers });
	}
	return json({ text }, { headers });
}

function vttToSrt(vtt) {
	return String(vtt)
		.replace(/^WEBVTT[^\n]*\n+/i, '')
		.replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g, '$1,$2')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

function auraOptions(body) {
	const input = { text: String(body.input) };
	const speaker = body.speaker || body.voice;
	if (speaker) input.speaker = String(speaker);
	const format = String(body.response_format || 'mp3').toLowerCase();
	if (format === 'mp3') input.encoding = 'mp3';
	else if (format === 'opus') { input.encoding = 'opus'; input.container = 'ogg'; }
	else if (format === 'aac') input.encoding = 'aac';
	else if (format === 'flac') input.encoding = 'flac';
	else if (format === 'wav') { input.encoding = 'linear16'; input.container = 'wav'; }
	else if (format === 'pcm') { input.encoding = 'linear16'; input.container = 'none'; }
	return input;
}

export async function handleSpeech(request, env, ctx, model) {
	let body;
	try {
		body = await request.json();
	} catch {
		throw new RequestError('Invalid JSON body', { status: 400 });
	}
	if (!body.input) {
		throw new RequestError('input is required', { status: 400, code: 'missing_input', param: 'input' });
	}

	let input;
	if (model.id.includes('melotts')) {
		input = { prompt: String(body.input), lang: body.language || body.lang || 'en' };
	} else if (model.id.includes('aura')) {
		input = auraOptions(body);
	} else {
		input = { text: String(body.input) };
	}

	const result = await runInference(request, env, ctx, {
		model,
		task: 'speech',
		body: input,
		endpoint: 'native',
	});

	const upstreamType = result.response.headers.get('Content-Type') || 'audio/mpeg';
	if (upstreamType.includes('json')) {
		const data = await result.response.json();
		const payload = data?.result ?? data;
		const audio = typeof payload === 'string' ? payload : (payload?.audio || payload?.audio_base64);
		await result.settle(result.estimate);
		if (typeof audio === 'string') {
			const bytes = base64ToBytes(audio);
			return new Response(bytes, {
				headers: inferenceHeaders(result, { 'Content-Type': 'audio/mpeg' }),
			});
		}
		throw new RequestError('Cloudflare returned an unexpected TTS payload.', { status: 502, code: 'upstream_invalid_response' });
	}

	const transform = new TransformStream({
		async flush() {
			await result.settle(result.estimate);
		},
	});
	const headers = inferenceHeaders(result, { 'Content-Type': upstreamType });
	headers.set('Content-Disposition', `inline; filename="speech.${audioExtension(upstreamType)}"`);
	return new Response(result.response.body.pipeThrough(transform), { headers });
}
