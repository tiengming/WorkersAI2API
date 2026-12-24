import { inferenceHeaders, runInference } from './inference.js';
import { json, RequestError } from '../utils.js';

const EMBEDDING_TASKS = new Set(['text-embeddings', 'multimodal-embeddings']);

/**
 * OpenAI-compatible /v1/embeddings.
 *
 * Text embedding models go through Cloudflare's OpenAI-compatible
 * `/ai/v1/embeddings`. Multimodal embedding models (e.g. embeddinggemma-2)
 * are called natively (`/ai/run/<id>` with `{ input }` / `{ messages }`) and
 * their result is unwrapped and normalised to the OpenAI list shape.
 */
export async function handleEmbeddings(request, env, ctx, model) {
	let body;
	try {
		body = await request.json();
	} catch {
		throw new RequestError('Invalid JSON body', { status: 400 });
	}
	if (body.input == null && body.messages == null) {
		throw new RequestError('input is required', { status: 400, code: 'missing_input', param: 'input' });
	}
	if (!EMBEDDING_TASKS.has(model.task)) {
		throw new RequestError(`Model "${model.id}" is not an embeddings model.`, { status: 400, code: 'model_task_mismatch' });
	}

	const native = model.task === 'multimodal-embeddings' || !model.openai_compatible;
	const upstreamBody = {};
	if (!native) upstreamBody.model = model.id;
	if (body.input != null) upstreamBody.input = body.input;
	if (body.messages != null) upstreamBody.messages = body.messages;
	if (body.encoding_format) upstreamBody.encoding_format = body.encoding_format;
	if (body.dimensions != null && Number.isFinite(Number(body.dimensions))) upstreamBody.dimensions = Number(body.dimensions);
	if (body.user) upstreamBody.user = body.user;

	const result = await runInference(request, env, ctx, {
		model,
		task: 'embeddings',
		body: upstreamBody,
		endpoint: native ? 'native' : 'openai',
	});

	let data;
	try {
		data = await result.response.json();
	} catch {
		const text = await result.response.text().catch(() => '');
		await result.settle(result.estimate);
		throw new RequestError(`Cloudflare returned a non-JSON response: ${text.slice(0, 200)}`, { status: 502, code: 'upstream_invalid_response' });
	}

	// Native /ai/run responses wrap the payload in `result`.
	const payload = data?.result ?? data;
	const rawItems = Array.isArray(payload?.data)
		? payload.data
		: Array.isArray(payload?.embeddings)
			? payload.embeddings
			: Array.isArray(payload)
				? payload
				: [];
	const normalized = rawItems.map((item, index) => {
		if (item && typeof item === 'object' && 'embedding' in item) {
			return { object: 'embedding', index: item.index ?? index, ...item };
		}
		return { object: 'embedding', index, embedding: item };
	});

	const usage = payload?.usage || data?.usage || null;
	const promptTokens = Number(usage?.prompt_tokens ?? usage?.total_tokens ?? 0);
	const rate = model.pricing?.tokens?.input_neurons_per_million || 50_000;
	const actual = promptTokens > 0 ? Math.ceil((promptTokens / 1e6) * rate) : result.estimate;
	const settlement = await result.settle(Math.max(1, actual), usage || { prompt_tokens: promptTokens || null, total_tokens: promptTokens || null });
	const headers = inferenceHeaders(result, { 'Content-Type': 'application/json; charset=utf-8' });
	headers.set('x-quota-remaining', String(settlement?.remaining ?? 0));

	return json({
		object: 'list',
		data: normalized,
		model: body.model || model.id,
		...(usage ? { usage: { ...usage, prompt_tokens: promptTokens, total_tokens: Number(usage.total_tokens ?? promptTokens) } } : {}),
	}, { headers });
}
