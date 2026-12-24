# Changelog

## 2.0.0

### Gateway
- OpenAI-compatible endpoints: chat, completions, responses (GPT-OSS), embeddings, images, audio, rerank, generic `/v1/run`.
- Anthropic-compatible `/v1/messages` and `/v1/messages/count_tokens`.
- Multimodal embeddings (`embeddinggemma-2`) through native `/ai/run` with OpenAI-shaped output.
- Image model request shapes: FLUX.2 multipart, FLUX.1 schnell `{prompt, steps}`, binary outputs (phoenix) converted to `b64_json`.
- Audio: Aura `speaker`/encoding mapping, whisper-large-v3-turbo base64 JSON, Nova-3 raw binary + query options, clear rejection for realtime-only Flux.
- Rerank validation (bge-reranker only), generic `/v1/run` strips `model` and supports binary image classification.
- OpenAI default model aliases (`whisper-1`, `tts-1`, `dall-e-3`) map to available free models.
- Dynamic catalog: paginated live search, snapshot supplementation, full catalog shown by default with opt-in filters, cache key `catalog:cache:v6`.
- Quota: advisory enforcement by default (Cloudflare is final authority), strict mode optional, per-account failover ordered by remaining neurons, accurate usage settlement.
- Settings: AI Gateway, quota enforcement mode, catalog filters, aliases, benchmarks. No forced max output tokens.
- Account token test reports total model count via `result_info.total_count`.

### UI
- Tailwind CSS + daisyUI with custom violet light/dark themes, persisted theme toggle.
- Redesigned landing: animated gradient orbs, gradient headline, ledger card, feature cards, sticky-header catalog with model avatars, capability filter chips, sortable/filterable table, detail modal, rich footer.
- Redesigned admin: login card, sidebar with quick links, KPI cards, quota + environment cards, per-account/top-model lists, 7-day usage chart, toast notifications, loading states, skeletons.
- Redesigned bilingual docs pages with breadcrumb pills and consistent typography.
