import { getActiveAccounts, getSettings } from '../config.js';
import { parsePricingMarkdown, PRICING_URL } from './pricing.js';
import { normalizeModel } from './normalize.js';
import { rankModels, shortModelId } from './ranking.js';
import snapshot from '../data/catalog-snapshot.js';

const CATALOG_KEY = 'catalog:cache:v6';
const PRICING_KEY = 'pricing:cache:v2';
const CATALOG_TTL_MS = 15 * 60 * 1000;
const PRICING_TTL_MS = 6 * 60 * 60 * 1000;

let inflight = null;

async function fetchJson(url, init = {}) {
	const response = await fetch(url, init);
	const text = await response.text();
	let data;
	try {
		data = JSON.parse(text);
	} catch {
		throw new Error(`Invalid JSON from ${url}: ${text.slice(0, 160)}`);
	}
	if (!response.ok || data?.success === false) {
		const message = data?.errors?.[0]?.message || text.slice(0, 200);
		throw new Error(`Cloudflare API ${response.status}: ${message}`);
	}
	return data;
}

function shuffle(items) {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

async function fetchModelsPage(account, page, format) {
	const params = new URLSearchParams({
		per_page: '100',
		page: String(page),
		hide_experimental: 'false',
		include_deprecated: 'true',
	});
	if (format) params.set('format', format);
	const url = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/models/search?${params}`;
	const data = await fetchJson(url, {
		headers: {
			Authorization: `Bearer ${account.apiToken}`,
			Accept: 'application/json',
		},
	});
	const models = Array.isArray(data.result) ? data.result : (Array.isArray(data.data) ? data.data : []);
	return { models, info: data.result_info || data.resultInfo || null };
}

/**
 * The Workers AI model search endpoint currently returns ~300 models for
 * accounts with access to every partner model. Its page size is not a
 * reliable constant: the API may cap `per_page` below 100 or ignore it, so
 * stop on empty pages / unchanged content rather than on `length < 100`.
 */
async function fetchFormat(account, format) {
	const seen = new Set();
	const models = [];
	let firstPageSize = 0;
	const MAX_PAGES = 40;

	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const { models: pageModels, info } = await fetchModelsPage(account, page, format);
		if (page === 1) firstPageSize = pageModels.length;
		if (pageModels.length === 0) break;

		let added = 0;
		for (const raw of pageModels) {
			const id = raw?.id != null ? String(raw.id) : null;
			if (id) {
				if (seen.has(id)) continue;
				seen.add(id);
			}
			models.push(raw);
			added += 1;
		}

		const totalPages = Number(info?.total_pages ?? info?.totalPages ?? 0);
		const totalCount = Number(info?.total_count ?? info?.totalCount ?? 0);
		if (totalPages && page >= totalPages) break;
		if (totalCount && models.length >= totalCount) break;
		// Repeated page (API ignored the page parameter) — avoid looping.
		if (added === 0) break;
		// No pagination metadata: stop once the final short page arrives.
		if (!totalPages && !totalCount && firstPageSize && pageModels.length < firstPageSize) break;
	}
	return models;
}

/**
 * The native response carries the authoritative `task` object/properties; the
 * OpenRouter response carries pricing, context length and modality metadata.
 * Fetch both and merge, native fields winning on conflicts.
 */
function mergeFormats(native, openrouter) {
	const byId = new Map();
	for (const raw of openrouter) {
		if (raw?.id) byId.set(String(raw.id), { ...raw });
	}
	for (const raw of native) {
		if (!raw?.id) continue;
		const key = String(raw.id);
		const existing = byId.get(key);
		byId.set(key, existing ? { ...existing, ...raw } : { ...raw });
	}
	return [...byId.values()];
}

async function fetchAllModels(env) {
	const accounts = shuffle(await getActiveAccounts(env)).slice(0, 3);
	if (accounts.length === 0) throw new Error('No active Cloudflare account configured');

	let lastError = null;
	for (const account of accounts) {
		const [nativeResult, openrouterResult] = await Promise.allSettled([
			fetchFormat(account, null),
			fetchFormat(account, 'openrouter'),
		]);

		const native = nativeResult.status === 'fulfilled' ? nativeResult.value : [];
		const openrouter = openrouterResult.status === 'fulfilled' ? openrouterResult.value : [];
		const models = mergeFormats(native, openrouter);

		if (models.length > 0) {
			return {
				models,
				formats: {
					native: native.length,
					openrouter: openrouter.length,
					merged: models.length,
				},
				account: { id: account.id, name: account.name, accountId: account.accountId },
			};
		}

		lastError = nativeResult.status === 'rejected'
			? nativeResult.reason
			: openrouterResult.status === 'rejected'
				? openrouterResult.reason
				: lastError;
	}
	throw lastError || new Error('Unable to fetch models');
}

async function getPricing(env, { force = false } = {}) {
	const now = Date.now();
	let cached = null;
	try {
		cached = await env.KV.get(PRICING_KEY, 'json');
	} catch {
		cached = null;
	}

	if (!force && cached && now - cached.fetched_at < PRICING_TTL_MS) return cached;

	try {
		const response = await fetch(PRICING_URL, {
			headers: { Accept: 'text/markdown, text/plain;q=0.9, */*;q=0.5', 'User-Agent': 'WorkersAI2API/2.0' },
			cf: { cacheEverything: true, cacheTtl: 3600 },
		});
		if (!response.ok) throw new Error(`Pricing docs ${response.status}`);
		const markdown = await response.text();
		const parsed = parsePricingMarkdown(markdown);
		const record = { ...parsed, fetched_at: now };
		await env.KV.put(PRICING_KEY, JSON.stringify(record), { expirationTtl: 7 * 24 * 60 * 60 });
		return record;
	} catch (error) {
		if (cached) return { ...cached, stale: true, error: error.message };
		const fallback = snapshot.pricing || { models: {}, paidOnly: [], freeDailyNeurons: 10_000 };
		return { ...fallback, fetched_at: 0, stale: true, error: error.message };
	}
}

function snapshotById() {
	const map = new Map();
	for (const model of snapshot.models || []) map.set(model.id, model);
	return map;
}

function tally(models, key) {
	const out = {};
	for (const model of models) {
		const value = model[key] || 'unknown';
		out[value] = (out[value] || 0) + 1;
	}
	return out;
}

function mergeWithSnapshot(model, snapshotMap) {
	const base = snapshotMap.get(model.id);
	if (!base) return model;
	return {
		...base,
		...model,
		// Prefer live API values, fall back to snapshot metadata when absent.
		name: model.name || base.name,
		description: model.description || base.description,
		context_window: model.context_window || base.context_window,
		max_output_tokens: model.max_output_tokens || base.max_output_tokens,
		capabilities: { ...(base.capabilities || {}), ...(model.capabilities || {}) },
		pricing: model.pricing?.items?.length ? model.pricing : base.pricing,
		requires_paid: model.requires_paid || base.requires_paid,
		deprecated: Boolean(model.deprecated || base.deprecated),
		free: model.free && base.free !== false,
		free_daily_output_tokens: model.free_daily_output_tokens || base.free_daily_output_tokens,
		aliases: [...new Set([...(base.aliases || []), ...(model.aliases || [])])],
	};
}

async function buildCatalog(env) {
	const settings = await getSettings(env);
	const freeQuota = Number(settings.dailyNeurons) || 10_000;
	const snapshotMap = snapshotById();

	let pricing;
	let live;
	try {
		[pricing, live] = await Promise.allSettled([getPricing(env), fetchAllModels(env)]).then((results) => [
			results[0].status === 'fulfilled' ? results[0].value : null,
			results[1].status === 'fulfilled' ? results[1].value : null,
		]);
	} catch {
		pricing = null;
		live = null;
	}

	const paidOnly = new Set(pricing?.paidOnly || []);
	const pricingMap = pricing?.models || {};

	let models = [];
	let source = 'bundled-snapshot';

	if (live?.models?.length) {
		models = live.models
			.map((raw) => normalizeModel(raw, {
				paidOnly,
				pricing: pricingMap[String(raw.id)],
				freeQuota,
			}))
			.filter(Boolean);
		if (models.length > 0) source = 'cloudflare-models-api';
	}

	if (models.length === 0) {
		models = (snapshot.models || []).map((model) => ({
			...model,
			pricing: pricingMap[model.id] || model.pricing,
			requires_paid: model.requires_paid || paidOnly.has(model.id),
			free: !(model.requires_paid || paidOnly.has(model.id)),
		}));
	}

	// De-duplicate and enrich with the checked-in snapshot.
	const byId = new Map();
	for (const model of models) {
		const merged = mergeWithSnapshot(model, snapshotMap);
		merged.requires_paid = Boolean(merged.requires_paid || paidOnly.has(merged.id));
		merged.free = !merged.requires_paid;
		byId.set(merged.id, merged);
	}

	// The live search API can return a smaller `@cf/` set than the official
	// docs index (e.g. models hidden from the search response or partner models
	// only listed in docs). Supplement the live catalog with snapshot models
	// that are missing, so the full official catalog stays available. They are
	// flagged `snapshot_only` and marked paid/free from pricing metadata.
	let snapshotSupplemented = 0;
	for (const base of snapshot.models || []) {
		if (byId.has(base.id)) continue;
		const requiresPaid = Boolean(base.requires_paid || paidOnly.has(base.id));
		byId.set(base.id, {
			...base,
			pricing: pricingMap[base.id] || base.pricing,
			requires_paid: requiresPaid,
			free: !requiresPaid,
			snapshot_only: true,
		});
		snapshotSupplemented += 1;
	}

	const rankedAll = rankModels([...byId.values()], settings.benchmarks || {});
	const twoYearsAgo = Date.now() - (2 * 365.25 * 24 * 60 * 60 * 1000);
	const lowPerformance = (model) => model?.performance?.tier === 'D';
	const isOld = (model) => {
		const created = model?.created_at ? Date.parse(model.created_at) : null;
		return Number.isFinite(created) && created < twoYearsAgo;
	};
	// The full catalog is shown by default. Operators can opt into hiding
	// low-performance (tier D) models and/or models older than two years from
	// the admin settings; the landing page then reports how many were hidden.
	const hideLowPerformance = settings.hideLowPerformance === true;
	const hideOldModels = settings.hideOldModels === true;
	let hiddenLowPerformance = 0;
	let hiddenOld = 0;
	const ranked = rankedAll.filter((model) => {
		if (hideLowPerformance && lowPerformance(model)) {
			hiddenLowPerformance += 1;
			return false;
		}
		if (hideOldModels && isOld(model)) {
			hiddenOld += 1;
			return false;
		}
		return true;
	});
	const now = Date.now();
	const authors = tally(ranked, 'author');
	const tasks = tally(ranked, 'task');
	return {
		models: ranked,
		meta: {
			source,
			fetched_at: now,
			pricing_updated_at: pricing?.updatedAt || null,
			pricing_fetched_at: pricing?.fetched_at || 0,
			pricing_stale: Boolean(pricing?.stale),
			pricing_error: pricing?.error || null,
			free_daily_neurons: freeQuota,
			total_models: ranked.length,
			available_models: rankedAll.length,
			snapshot_supplemented: snapshotSupplemented,
			available_free_models: rankedAll.filter((model) => model.free).length,
			low_performance_models: rankedAll.filter(lowPerformance).length,
			old_models: rankedAll.filter(isOld).length,
			hidden_low_performance: hiddenLowPerformance,
			hidden_old: hiddenOld,
			free_models: ranked.filter((model) => model.free).length,
			paid_models: ranked.filter((model) => model.requires_paid).length,
			deprecated_models: ranked.filter((model) => model.deprecated).length,
			partner_models: ranked.filter((model) => model.author && model.author !== 'Cloudflare').length,
			authors,
			tasks,
			formats: live?.formats || null,
			account: live?.account || null,
			stale: source !== 'cloudflare-models-api',
			version: snapshot.generated_at || null,
		},
	};
}

async function refresh(env) {
	if (inflight) return inflight;
	inflight = (async () => {
		try {
			const result = await buildCatalog(env);
			const ttl = result.meta.source === 'cloudflare-models-api' ? 7 * 24 * 60 * 60 : 60 * 60;
			await env.KV.put(CATALOG_KEY, JSON.stringify(result), { expirationTtl: ttl });
			return result;
		} finally {
			inflight = null;
		}
	})();
	return inflight;
}

/**
 * Returns the dynamic catalog. Requests never wait for a refresh when a stale
 * copy exists: stale-while-revalidate keeps /v1/models fast and resilient.
 */
export async function getCatalog(env, ctx, { force = false } = {}) {
	let cached = null;
	try {
		cached = await env.KV.get(CATALOG_KEY, 'json');
	} catch {
		cached = null;
	}

	const age = cached ? Date.now() - cached.meta.fetched_at : Infinity;
	if (!force && cached && age < CATALOG_TTL_MS) return cached;

	if (!force && cached) {
		ctx?.waitUntil?.(refresh(env).catch(() => {}));
		return { ...cached, meta: { ...cached.meta, stale: true } };
	}

	try {
		return await refresh(env);
	} catch (error) {
		if (cached) return { ...cached, meta: { ...cached.meta, stale: true, error: error.message } };
		const models = (snapshot.models || []).map((model) => ({ ...model }));
		return {
			models,
			meta: {
				source: 'bundled-snapshot',
				fetched_at: Date.now(),
				free_daily_neurons: 10_000,
				total_models: models.length,
				free_models: models.filter((model) => model.free).length,
				paid_models: models.filter((model) => model.requires_paid).length,
				deprecated_models: models.filter((model) => model.deprecated).length,
				partner_models: models.filter((model) => model.author && model.author !== 'Cloudflare').length,
				authors: tally(models, 'author'),
				tasks: tally(models, 'task'),
				stale: true,
				error: error.message,
			},
		};
	}
}

export function findModel(catalog, requested, customAliases = {}) {
	if (!requested) return null;
	const needle = String(requested).trim().toLowerCase();
	const exact = catalog.models.find((model) => model.id.toLowerCase() === needle);
	if (exact) return exact;

	const alias = Object.entries(customAliases || {}).find(([key]) => key.toLowerCase() === needle);
	if (alias) {
		const target = catalog.models.find((model) => model.id === alias[1] || shortModelId(model.id) === alias[1]);
		if (target) return target;
	}

	const shortMatches = catalog.models.filter((model) => shortModelId(model.id).toLowerCase() === needle);
	if (shortMatches.length === 1) return shortMatches[0];

	const unique = catalog.models.filter((model) => model.id.toLowerCase().includes(needle));
	return unique.length === 1 ? unique[0] : null;
}

export function publicModel(model) {
	return {
		id: model.id,
		object: 'model',
		created: model.created_unix || 0,
		owned_by: model.author || 'cloudflare',
		name: model.name,
		description: model.description,
		created_at: model.created_at,
		task: model.task,
		context_window: model.context_window,
		max_output_tokens: model.max_output_tokens,
		capabilities: model.capabilities,
		modalities: model.modalities,
		pricing: model.pricing,
		free: model.free,
		requires_paid: model.requires_paid,
		deprecated: model.deprecated,
		free_daily_output_tokens: model.free_daily_output_tokens,
		performance: model.performance,
		endpoints: model.endpoints,
		aliases: model.aliases,
		docs_url: model.docs_url,
	};
}

export { snapshot };
