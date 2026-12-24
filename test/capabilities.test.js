import { env, runInDurableObject, SELF } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ACCOUNT,
	API_KEY,
	authHeaders,
	makeModel,
	seedCatalog,
	seedConfig,
} from './fixtures.js';
import { utcDay } from '../src/utils.js';

const ORIGIN = 'https://gateway.test';

function url(path) {
	return `${ORIGIN}${path}`;
}

function post(path, body, headers = authHeaders()) {
	return SELF.fetch(url(path), {
		method: 'POST',
		headers,
		body: JSON.stringify(body),
	});
}

function upstreamJson(data, status = 200) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});
}

function mockFetch(handler) {
	const fn = vi.fn(handler);
	vi.stubGlobal('fetch', fn);
	return fn;
}

function toBase64(text) {
	return btoa(text);
}

const MODELS = [
	// Text embeddings (OpenAI-compatible upstream path)
	makeModel({
		id: '@cf/baai/bge-m3',
		name: 'bge-m3',
		task: { name: 'Text Embeddings' },
	}),
	// Multimodal embeddings (native /ai/run path)
	{
		...makeModel({
			id: '@cf/google/embeddinggemma-2',
			name: 'embeddinggemma-2',
			task: { name: 'Multimodal Embeddings' },
			description: 'Multimodal embedding model.',
		}),
		task: 'multimodal-embeddings',
		openai_compatible: false,
		pricing: {
			items: [{ kind: 'input_token', usd: 0.0017, neurons: 155, unit: 'per M input tokens' }],
			tokens: { input_usd_per_million: 0.0017, input_neurons_per_million: 155 },
			display: '$0.0017 / input',
			source: 'test',
		},
	},
	// Image models
	makeModel({
		id: '@cf/black-forest-labs/flux-1-schnell',
		name: 'flux-1-schnell',
		task: { name: 'Text-to-Image' },
		properties: {},
	}),
	makeModel({
		id: '@cf/black-forest-labs/flux-2-dev',
		name: 'flux-2-dev',
		task: { name: 'Text-to-Image' },
		properties: {},
	}),
	makeModel({
		id: '@cf/leonardo/phoenix-1.0',
		name: 'phoenix-1.0',
		task: { name: 'Text-to-Image' },
		properties: {},
	}),
	// Speech
	makeModel({
		id: '@cf/deepgram/aura-2-en',
		name: 'aura-2-en',
		task: { name: 'Text-to-Speech' },
		properties: {},
	}),
	// Transcription
	makeModel({
		id: '@cf/openai/whisper-large-v3-turbo',
		name: 'whisper-large-v3-turbo',
		task: { name: 'Automatic Speech Recognition' },
		properties: {},
	}),
	makeModel({
		id: '@cf/deepgram/nova-3',
		name: 'nova-3',
		task: { name: 'Automatic Speech Recognition' },
		properties: {},
	}),
	makeModel({
		id: '@cf/deepgram/flux',
		name: 'flux',
		task: { name: 'Automatic Speech Recognition' },
		properties: {},
	}),
	// Classification / rerank
	makeModel({
		id: '@cf/baai/bge-reranker-base-v2',
		name: 'bge-reranker-base-v2',
		task: { name: 'Text Classification' },
		properties: {},
	}),
	makeModel({
		id: '@cf/huggingface/distilbert-sst-2-int8',
		name: 'distilbert-sst-2-int8',
		task: { name: 'Text Classification' },
		properties: {},
	}),
	// Generic /v1/run models
	makeModel({
		id: '@cf/moondream/moondream3.1-9B-A2B',
		name: 'moondream3.1-9B-A2B',
		task: { name: 'Image-to-Text' },
		properties: {},
	}),
	makeModel({
		id: '@cf/microsoft/resnet-50',
		name: 'resnet-50',
		task: { name: 'Image Classification' },
		properties: {},
	}),
];

beforeEach(async () => {
	const stub = env.QUOTA.get(env.QUOTA.idFromName(`${ACCOUNT.id}:${utcDay()}`));
	await runInDurableObject(stub, async (_instance, state) => {
		await state.storage.deleteAll();
	});
	await seedConfig();
	await seedCatalog(MODELS);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('embeddings endpoints', () => {
	it('routes text embeddings through the OpenAI-compatible endpoint', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			object: 'list',
			data: [{ object: 'embedding', index: 0, embedding: [0.1, 0.2] }],
			model: '@cf/baai/bge-m3',
			usage: { prompt_tokens: 4, total_tokens: 4 },
		}));

		const response = await post('/v1/embeddings', { model: '@cf/baai/bge-m3', input: 'hello' });
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.object).toBe('list');
		expect(data.data[0].embedding).toEqual([0.1, 0.2]);

		const [target, init] = fetchMock.mock.calls[0];
		expect(target).toBe(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT.accountId}/ai/v1/embeddings`);
		expect(JSON.parse(init.body).model).toBe('@cf/baai/bge-m3');
	});

	it('supports multimodal embedding models through native /ai/run', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			success: true,
			result: {
				id: 'embd_1',
				object: 'list',
				created: 1,
				model: '@cf/google/embeddinggemma-2',
				data: [
					{ object: 'embedding', index: 0, embedding: [1, 2] },
					{ object: 'embedding', index: 1, embedding: [3, 4] },
				],
				usage: { prompt_tokens: 5, total_tokens: 5 },
			},
		}));

		const response = await post('/v1/embeddings', {
			model: '@cf/google/embeddinggemma-2',
			input: ['a', 'b'],
			dimensions: 256,
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.data).toHaveLength(2);
		expect(data.data[1].embedding).toEqual([3, 4]);
		expect(data.model).toBe('@cf/google/embeddinggemma-2');

		const [target, init] = fetchMock.mock.calls[0];
		expect(target).toBe(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT.accountId}/ai/run/@cf/google/embeddinggemma-2`);
		const sent = JSON.parse(init.body);
		expect(sent.input).toEqual(['a', 'b']);
		expect(sent.dimensions).toBe(256);
		expect(sent.model).toBeUndefined();
	});
});

describe('image endpoints', () => {
	it('sends only prompt and steps to flux-1-schnell', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({ success: true, result: { image: 'aGVsbG8=' } }));

		const response = await post('/v1/images/generations', {
			model: '@cf/black-forest-labs/flux-1-schnell',
			prompt: 'a cat',
			size: '1024x1024',
			steps: 50,
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.data[0].b64_json).toBe('aGVsbG8=');

		const [, init] = fetchMock.mock.calls[0];
		const sent = JSON.parse(init.body);
		expect(Object.keys(sent).sort()).toEqual(['prompt', 'steps']);
		expect(sent.steps).toBe(8);
	});

	it('sends multipart form data to flux-2 models', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({ success: true, result: { image: 'aW1n' } }));

		const response = await post('/v1/images/generations', {
			model: '@cf/black-forest-labs/flux-2-dev',
			prompt: 'alps',
			size: '1024x768',
			steps: 25,
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.data[0].b64_json).toBe('aW1n');

		const [, init] = fetchMock.mock.calls[0];
		expect(init.body).toBeInstanceOf(FormData);
		expect(init.body.get('prompt')).toBe('alps');
		expect(init.body.get('steps')).toBe('25');
		expect(init.body.get('width')).toBe('1024');
		expect(init.body.get('height')).toBe('768');
		expect(init.headers.get('Content-Type')).toBeNull();
	});

	it('handles binary image responses from phoenix', async () => {
		mockFetch(async () => new Response(new Uint8Array([1, 2, 3]), {
			headers: { 'Content-Type': 'image/jpeg' },
		}));

		const response = await post('/v1/images/generations', {
			model: '@cf/leonardo/phoenix-1.0',
			prompt: 'a dog',
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.data[0].b64_json).toBe('AQID');
	});
});

describe('audio endpoints', () => {
	it('maps OpenAI voice and response_format to Aura speaker and encoding', async () => {
		const fetchMock = mockFetch(async () => new Response(new Uint8Array([1, 2, 3]), {
			headers: { 'Content-Type': 'audio/mpeg' },
		}));

		const response = await post('/v1/audio/speech', {
			model: '@cf/deepgram/aura-2-en',
			input: 'hello world',
			voice: 'luna',
			response_format: 'mp3',
		});
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('audio/mpeg');

		const [target, init] = fetchMock.mock.calls[0];
		expect(target).toContain('/ai/run/@cf/deepgram/aura-2-en');
		const sent = JSON.parse(init.body);
		expect(sent).toEqual({ text: 'hello world', speaker: 'luna', encoding: 'mp3' });
	});

	it('sends base64 JSON audio to whisper-large-v3-turbo', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			success: true,
			result: {
				text: 'hello world',
				transcription_info: { language: 'en', duration: 1.25 },
				words: [{ word: 'hello', start: 0, end: 0.5 }],
			},
		}));

		const form = new FormData();
		form.append('file', new Blob([new TextEncoder().encode('abc')], { type: 'audio/mpeg' }), 'a.mp3');
		form.append('model', '@cf/openai/whisper-large-v3-turbo');
		form.append('language', 'en');
		form.append('prompt', 'context');
		const response = await SELF.fetch(url('/v1/audio/transcriptions'), {
			method: 'POST',
			headers: { Authorization: `Bearer ${API_KEY}` },
			body: form,
		});
		expect(response.status).toBe(200);
		expect((await response.json()).text).toBe('hello world');

		const [target, init] = fetchMock.mock.calls[0];
		expect(target).toContain('/ai/run/@cf/openai/whisper-large-v3-turbo');
		const sent = JSON.parse(init.body);
		expect(sent.audio).toBe(toBase64('abc'));
		expect(sent.language).toBe('en');
		expect(sent.initial_prompt).toBe('context');
	});

	it('sends raw audio with query options to nova-3 and parses Deepgram output', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			success: true,
			result: {
				results: {
					channels: [{
						alternatives: [{
							transcript: 'nova text',
							words: [{ word: 'nova', start: 0, end: 0.5, confidence: 0.9 }],
						}],
					}],
				},
			},
		}));

		const form = new FormData();
		form.append('file', new Blob([new TextEncoder().encode('xyz')], { type: 'audio/mpeg' }), 'a.mp3');
		form.append('model', '@cf/deepgram/nova-3');
		form.append('language', 'en');
		const response = await SELF.fetch(url('/v1/audio/transcriptions'), {
			method: 'POST',
			headers: { Authorization: `Bearer ${API_KEY}` },
			body: form,
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.text).toBe('nova text');

		const [target, init] = fetchMock.mock.calls[0];
		expect(target).toContain('/ai/run/@cf/deepgram/nova-3?');
		expect(target).toContain('smart_format=true');
		expect(target).toContain('language=en');
		expect(init.headers.get('Content-Type')).toBe('audio/mpeg');
		expect(new TextDecoder().decode(init.body)).toBe('xyz');
	});

	it('rejects the realtime-only Deepgram Flux model with a clear error', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({}));
		const form = new FormData();
		form.append('file', new Blob([new TextEncoder().encode('xyz')], { type: 'audio/mpeg' }), 'a.mp3');
		form.append('model', '@cf/deepgram/flux');
		const response = await SELF.fetch(url('/v1/audio/transcriptions'), {
			method: 'POST',
			headers: { Authorization: `Bearer ${API_KEY}` },
			body: form,
		});
		expect(response.status).toBe(400);
		expect((await response.json()).error.code).toBe('streaming_only_model');
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

describe('rerank and generic /v1/run endpoints', () => {
	it('reranks documents with a bge-reranker model', async () => {
		mockFetch(async () => upstreamJson({
			success: true,
			result: { response: [{ id: 1, score: 0.9 }, { id: 0, score: 0.2 }] },
		}));

		const response = await post('/v1/rerank', {
			model: '@cf/baai/bge-reranker-base-v2',
			query: 'what is ai',
			documents: ['banana', 'ai is artificial intelligence'],
			top_n: 1,
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.results).toHaveLength(1);
		expect(data.results[0].index).toBe(1);
		expect(data.results[0].document).toBe('ai is artificial intelligence');
	});

	it('rejects non-reranker classifiers on /v1/rerank', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({}));
		const response = await post('/v1/rerank', {
			model: '@cf/huggingface/distilbert-sst-2-int8',
			query: 'q',
			documents: ['a'],
		});
		expect(response.status).toBe(400);
		expect((await response.json()).error.code).toBe('model_not_reranker');
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('strips the gateway model field before calling native /v1/run', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			success: true,
			result: { answer: 'a cat' },
		}));

		const response = await post('/v1/run', {
			model: '@cf/moondream/moondream3.1-9B-A2B',
			image: 'data:image/png;base64,AQID',
			question: 'what is this?',
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.result).toEqual({ answer: 'a cat' });

		const [, init] = fetchMock.mock.calls[0];
		const sent = JSON.parse(init.body);
		expect(sent.model).toBeUndefined();
		expect(sent.question).toBe('what is this?');
	});

	it('sends decoded image bytes for image-classification runs', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({
			success: true,
			result: [{ label: 'cat', score: 0.9 }],
		}));

		const response = await post('/v1/run', {
			model: '@cf/microsoft/resnet-50',
			image: 'data:image/png;base64,AQID',
		});
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.result[0].label).toBe('cat');

		const [, init] = fetchMock.mock.calls[0];
		expect(init.headers.get('Content-Type')).toBe('image/png');
		expect(new Uint8Array(init.body)).toEqual(new Uint8Array([1, 2, 3]));
	});
});

describe('OpenAI default model aliases', () => {
	it('maps tts-1 to an available free TTS model', async () => {
		const fetchMock = mockFetch(async () => new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'audio/mpeg' } }));
		const response = await post('/v1/audio/speech', { model: 'tts-1', input: 'hi' });
		expect(response.status).toBe(200);
		expect(String(fetchMock.mock.calls[0][0])).toContain('/ai/run/@cf/deepgram/aura-2-en');
	});

	it('maps whisper-1 to a non-realtime whisper model', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({ success: true, result: { text: 'hi' } }));
		const form = new FormData();
		form.append('file', new Blob([new TextEncoder().encode('abc')], { type: 'audio/mpeg' }), 'a.mp3');
		form.append('model', 'whisper-1');
		const response = await SELF.fetch(url('/v1/audio/transcriptions'), {
			method: 'POST',
			headers: { Authorization: `Bearer ${API_KEY}` },
			body: form,
		});
		expect(response.status).toBe(200);
		expect(String(fetchMock.mock.calls[0][0])).toContain('/ai/run/@cf/openai/whisper-large-v3-turbo');
	});

	it('maps dall-e-3 to flux-1-schnell', async () => {
		const fetchMock = mockFetch(async () => upstreamJson({ success: true, result: { image: 'aW1n' } }));
		const response = await post('/v1/images/generations', { model: 'dall-e-3', prompt: 'a cat' });
		expect(response.status).toBe(200);
		expect(String(fetchMock.mock.calls[0][0])).toContain('/ai/run/@cf/black-forest-labs/flux-1-schnell');
	});
});
