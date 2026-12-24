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

function parseSize(size, fallback = 1024) {
	const match = String(size || '').match(/(\d+)\s*[x×]\s*(\d+)/i);
	if (!match) return { width: fallback, height: fallback };
	return { width: Number(match[1]), height: Number(match[2]) };
}

function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}

function decodeDataUri(value) {
	const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(String(value || ''));
	if (!match) return null;
	const contentType = match[1] || 'application/octet-stream';
	if (match[2]) {
		const binary = atob(match[3]);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
		return { bytes, contentType };
	}
	return { bytes: new TextEncoder().encode(decodeURIComponent(match[3])), contentType };
}

function extensionFor(contentType) {
	if (/png/i.test(contentType)) return 'png';
	if (/webp/i.test(contentType)) return 'webp';
	if (/gif/i.test(contentType)) return 'gif';
	return 'jpg';
}

function referenceImages(body) {
	const refs = [];
	if (Array.isArray(body.images)) refs.push(...body.images);
	if (body.image != null) refs.push(body.image);
	for (let index = 0; index < 4; index += 1) {
		if (body[`input_image_${index}`] != null) refs.push(body[`input_image_${index}`]);
	}
	return refs;
}

function isFlux2(modelId) {
	return /flux-2/.test(modelId);
}

function isFlux1Schnell(modelId) {
	return /flux-1-schnell/.test(modelId);
}

function defaultImageSize(modelId) {
	if (/lucid-origin|phoenix/.test(modelId)) return 1120;
	return 1024;
}

/**
 * Different Workers AI image models take different request shapes:
 *  - FLUX.2 family: multipart/form-data (`prompt`, `steps`, `width`, `height`, ...)
 *  - FLUX.1 schnell: JSON `{ prompt, steps }` only (additionalProperties: false)
 *  - Leonardo lucid-origin / phoenix: JSON with prompt/size/steps/guidance/seed
 */
function buildImageRequest(model, body, width, height, index) {
	const prompt = String(body.prompt);
	const requestedSteps = Number(body.steps ?? body.num_steps);

	if (isFlux2(model.id)) {
		const form = new FormData();
		form.append('prompt', prompt);
		const steps = Number.isFinite(requestedSteps) && requestedSteps > 0 ? Math.min(50, requestedSteps) : 25;
		form.append('steps', String(steps));
		form.append('width', String(width));
		form.append('height', String(height));
		if (body.guidance != null) form.append('guidance', String(Number(body.guidance)));
		if (body.seed != null) form.append('seed', String(Number(body.seed) + index));
		const refs = referenceImages(body);
		for (let refIndex = 0; refIndex < Math.min(4, refs.length); refIndex += 1) {
			const ref = refs[refIndex];
			const uri = typeof ref === 'string' ? ref : (ref?.url || ref?.data || null);
			const decoded = decodeDataUri(uri);
			if (!decoded) continue;
			const blob = new Blob([decoded.bytes], { type: decoded.contentType });
			form.append(`input_image_${refIndex}`, blob, `image_${refIndex}.${extensionFor(decoded.contentType)}`);
		}
		return {
			payload: { prompt, steps, width, height },
			rawBody: form,
			contentType: null, // let fetch set multipart boundary
		};
	}

	if (isFlux1Schnell(model.id)) {
		const steps = Number.isFinite(requestedSteps) && requestedSteps > 0 ? clamp(Math.round(requestedSteps), 1, 8) : 4;
		const payload = { prompt, steps };
		return { payload, rawBody: null, contentType: 'application/json' };
	}

	const payload = { prompt, width, height };
	if (Number.isFinite(requestedSteps) && requestedSteps > 0) payload.steps = Math.round(requestedSteps);
	if (body.seed != null) payload.seed = Number(body.seed) + index;
	if (body.negative_prompt) payload.negative_prompt = String(body.negative_prompt);
	if (body.guidance != null) payload.guidance = Number(body.guidance);
	return { payload, rawBody: null, contentType: 'application/json' };
}

export async function handleImages(request, env, ctx, model) {
	let body;
	try {
		body = await request.json();
	} catch {
		throw new RequestError('Invalid JSON body', { status: 400 });
	}
	if (!body.prompt) {
		throw new RequestError('prompt is required', { status: 400, code: 'missing_prompt', param: 'prompt' });
	}
	const count = clamp(Number(body.n) || 1, 1, 4);
	const fallback = defaultImageSize(model.id);
	const parsed = parseSize(body.size, fallback);
	const width = clamp(parsed.width, 64, 2048);
	const height = clamp(parsed.height, 64, 2048);

	const data = [];
	let lastResult = null;
	for (let index = 0; index < count; index += 1) {
		const built = buildImageRequest(model, body, width, height, index);
		const result = await runInference(request, env, ctx, {
			model,
			task: 'image',
			body: built.payload,
			endpoint: 'native',
			rawBody: built.rawBody,
			contentType: built.contentType,
		});

		const contentType = (result.response.headers.get('Content-Type') || '').toLowerCase();
		let image = null;
		let response = null;

		if (contentType.includes('image/') || contentType.includes('octet-stream')) {
			const bytes = new Uint8Array(await result.response.arrayBuffer());
			image = bytesToBase64(bytes);
		} else {
			try {
				response = await result.response.json();
			} catch {
				const text = await result.response.text().catch(() => '');
				await result.settle(result.estimate);
				throw new RequestError(`Cloudflare returned an unreadable image response: ${text.slice(0, 200)}`, { status: 502, code: 'upstream_invalid_response' });
			}
			const payload = response?.result ?? response;
			if (typeof payload === 'string') image = payload;
			else if (payload && typeof payload === 'object') {
				image = payload.image || payload.images?.[0] || payload.result?.image || payload.data?.[0]?.b64_json || null;
			}
		}

		if (!image) {
			await result.settle(result.estimate);
			throw new RequestError('Cloudflare returned no image data.', { status: 502, code: 'upstream_invalid_response' });
		}
		await result.settle(result.estimate);
		lastResult = result;
		data.push({
			b64_json: image,
			revised_prompt: body.prompt,
		});
	}

	const headers = inferenceHeaders(lastResult, { 'Content-Type': 'application/json; charset=utf-8' });
	return json({
		created: Math.floor(Date.now() / 1000),
		data,
		model: body.model || model.id,
	}, { headers });
}

/** Generic passthrough for models that do not have a dedicated OpenAI-shaped endpoint. */
export async function handleRun(request, env, ctx, model) {
	let body;
	try {
		body = await request.json();
	} catch {
		throw new RequestError('Invalid JSON body', { status: 400 });
	}
	const { model: _modelName, inputs: bodyInputs, input: bodyInput, ...rest } = body;
	const inputs = bodyInputs ?? bodyInput ?? rest;

	let payload = inputs;
	let rawBody = null;
	let contentType = 'application/json';

	// Image classification models take raw image bytes rather than JSON.
	if (model.task === 'image-classification') {
		const imageValue = typeof inputs === 'string' ? inputs : inputs?.image;
		const decoded = typeof imageValue === 'string' ? decodeDataUri(imageValue) : null;
		if (decoded) {
			rawBody = decoded.bytes;
			contentType = decoded.contentType || 'image/jpeg';
			payload = {};
		}
	}

	const result = await runInference(request, env, ctx, {
		model,
		task: 'generic',
		body: payload,
		endpoint: 'native',
		rawBody,
		contentType,
	});

	let response;
	try {
		response = await result.response.json();
	} catch {
		const text = await result.response.text().catch(() => '');
		await result.settle(result.estimate);
		throw new RequestError(`Cloudflare returned a non-JSON response: ${text.slice(0, 200)}`, { status: 502, code: 'upstream_invalid_response' });
	}
	await result.settle(result.estimate);
	const headers = inferenceHeaders(result, { 'Content-Type': 'application/json; charset=utf-8' });
	return json({
		model: body.model || model.id,
		task: model.task,
		result: response?.result ?? response,
		raw: response,
	}, { headers });
}

/** Jina/Cohere-style rerank endpoint backed by @cf/baai/bge-reranker-* models. */
export async function handleRerank(request, env, ctx, model) {
	let body;
	try {
		body = await request.json();
	} catch {
		throw new RequestError('Invalid JSON body', { status: 400 });
	}
	if (!/rerank/i.test(model.id)) {
		throw new RequestError(
			`Model "${model.id}" is a general classifier, not a reranker. Use /v1/run for classification tasks.`,
			{ status: 400, code: 'model_not_reranker' },
		);
	}
	if (!body.query) throw new RequestError('query is required', { status: 400, code: 'missing_query' });
	if (!Array.isArray(body.documents) || body.documents.length === 0) {
		throw new RequestError('documents must be a non-empty array', { status: 400, code: 'missing_documents' });
	}
	const documents = body.documents.map((document) => (typeof document === 'string' ? document : (document.text || document.content || '')));
	const topN = Math.min(documents.length, Math.max(1, Number(body.top_n || body.top_k) || documents.length));

	const result = await runInference(request, env, ctx, {
		model,
		task: 'generic',
		body: { query: body.query, contexts: documents.map((text) => ({ text })), top_k: topN },
		endpoint: 'native',
	});

	const data = await result.response.json();
	await result.settle(result.estimate);
	const raw = data?.result?.response || data?.result || data?.response || [];
	const results = (Array.isArray(raw) ? raw : []).map((item) => {
		const index = Number(item.id ?? item.index);
		return {
			index: Number.isFinite(index) ? index : null,
			relevance_score: Number(item.score ?? item.relevance_score ?? 0),
			...(body.return_documents === false ? {} : { document: documents[index] ?? null }),
		};
	}).filter((item) => item.index != null).sort((a, b) => b.relevance_score - a.relevance_score).slice(0, topN);

	const headers = inferenceHeaders(result, { 'Content-Type': 'application/json; charset=utf-8' });
	return json({ id: `rerank_${Date.now()}`, model: body.model || model.id, results }, { headers });
}
