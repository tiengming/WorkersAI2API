import { findModel, getCatalog, publicModel } from '../catalog/index.js';
import { getSettings } from '../config.js';
import { RequestError } from '../utils.js';

export async function loadCatalog(env, ctx, { force = false } = {}) {
	return getCatalog(env, ctx, { force });
}

const AUTO_MODEL_ALIASES = new Set(['auto', 'best', 'default', 'recommended']);
const CHEAP_MODEL_ALIASES = new Set(['cheapest', 'cheap', 'economy', 'budget']);
const LONG_CONTEXT_ALIASES = new Set(['long-context', 'largest-context', 'max-context']);
const NEWEST_MODEL_ALIASES = new Set(['newest', 'latest', 'recent']);

function taskList(task) {
	if (task == null) return null;
	return Array.isArray(task) ? task : [task];
}

function pickAutoModel(catalog, requested, task) {
	const tasks = taskList(task);
	const candidates = catalog.models.filter((item) => item.free && (!tasks || tasks.includes(item.task)));
	if (candidates.length === 0) return null;
	const key = String(requested || '').toLowerCase();
	if (AUTO_MODEL_ALIASES.has(key)) {
		return [...candidates].sort((a, b) => (b.performance?.score || 0) - (a.performance?.score || 0))[0];
	}
	if (CHEAP_MODEL_ALIASES.has(key)) {
		const priceOf = (item) => Number(item.pricing?.tokens?.output_usd_per_million ?? item.pricing?.items?.[0]?.usd ?? Infinity);
		return [...candidates].sort((a, b) => priceOf(a) - priceOf(b))[0];
	}
	if (LONG_CONTEXT_ALIASES.has(key)) {
		return [...candidates].sort((a, b) => (b.context_window || 0) - (a.context_window || 0))[0];
	}
	if (NEWEST_MODEL_ALIASES.has(key)) {
		return [...candidates].sort((a, b) => (Date.parse(b.created_at || 0) || 0) - (Date.parse(a.created_at || 0) || 0))[0];
	}
	return null;
}

export function resolveModel(catalog, requested, settings, { task = null, freeOnly = true } = {}) {
	const tasks = taskList(task);
	const hasAlias = Boolean(settings?.aliases && (settings.aliases[requested] || settings.aliases[String(requested).toLowerCase()]));
	const auto = hasAlias ? null : pickAutoModel(catalog, requested, tasks);
	const model = auto || findModel(catalog, requested, settings?.aliases || {});
	if (!model) {
		const needle = String(requested || '').toLowerCase();
		const suggestions = catalog.models
			.filter((item) => item.free && (!tasks || tasks.includes(item.task)))
			.filter((item) => !needle || item.id.toLowerCase().includes(needle.slice(0, 3)))
			.slice(0, 5)
			.map((item) => item.id);
		const error = new RequestError(
			`Model "${requested}" was not found in the live Workers AI catalog. Call GET /v1/models for the current list.`,
			{ status: 404, code: 'model_not_found', extra: { suggestions } },
		);
		throw error;
	}
	if (freeOnly && model.requires_paid) {
		throw new RequestError(
			`Model "${model.id}" requires a Workers Paid plan or AI Gateway prepaid credits and is not available in the free catalog.`,
			{ status: 403, code: 'model_requires_paid_plan' },
		);
	}
	if (tasks && !tasks.includes(model.task)) {
		throw new RequestError(
			`Model "${model.id}" is a ${model.task} model, not ${tasks.join(' / ')}.`,
			{ status: 400, code: 'model_task_mismatch' },
		);
	}
	return model;
}

export async function catalogResponse(env, ctx, {
	includePaid = false,
	task = null,
	search = null,
	sort = 'performance',
	limit = null,
	force = false,
} = {}) {
	const catalog = await loadCatalog(env, ctx, { force });
	let models = catalog.models.filter((model) => model.free || includePaid);
	if (task) models = models.filter((model) => model.task === task);
	if (search) {
		const needle = String(search).toLowerCase();
		models = models.filter((model) => model.id.toLowerCase().includes(needle)
			|| model.name.toLowerCase().includes(needle)
			|| model.description.toLowerCase().includes(needle));
	}

	const sorters = {
		performance: (a, b) => (b.performance?.score || 0) - (a.performance?.score || 0),
		price: (a, b) => {
			const av = Number(a.pricing?.tokens?.output_usd_per_million ?? a.pricing?.items?.[0]?.usd ?? Infinity);
			const bv = Number(b.pricing?.tokens?.output_usd_per_million ?? b.pricing?.items?.[0]?.usd ?? Infinity);
			return av - bv;
		},
		context: (a, b) => (b.context_window || 0) - (a.context_window || 0),
		name: (a, b) => a.name.localeCompare(b.name),
		updated: (a, b) => (Date.parse(b.created_at || 0) || 0) - (Date.parse(a.created_at || 0) || 0),
	};
	models = [...models].sort(sorters[sort] || sorters.performance);
	if (limit) models = models.slice(0, limit);
	if (sort === 'performance') {
		models = models.map((model, index) => ({
			...model,
			performance: { ...(model.performance || {}), rank: index + 1 },
		}));
	}

	return {
		object: 'list',
		data: models.map(publicModel),
		meta: {
			...catalog.meta,
			returned: models.length,
			include_paid: includePaid,
			sort,
		},
	};
}

export { publicModel, getSettings };
