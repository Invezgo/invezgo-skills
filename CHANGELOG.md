# Changelog

All notable changes to this project are documented in this file.

## [2.1.0] - 2026-11-28

Tool registry regenerated from the latest Invezgo OpenAPI specification.

### Added
- `invezgo-data` tools: `large-orders` (the day's largest aggressor orders, realtime), `footprint` (volume per
  minute per price by aggressor side, realtime), `candle-brokers` (brokers behind one time window of up to 1 hour),
  `flow-of-funds` and `free-float`.

### Changed
- `running-trade`: `limit` now allows at most 500 rows per page (was 1000).
- `batch-order-book`: `time` accepts `HH:mm:ss` as well as `HH:mm`.
- Tool descriptions, arguments and references in all three skills follow the latest API documentation.

## [2.0.0] - 2026-10-27

Tool registry is now generated from the official Invezgo OpenAPI specification (Invezgo API 1.2).

### Added
- Every skill folder is self-contained (`scripts/run.mjs` + `scripts/tools.mjs`), so a single skill can be
  installed in Hermes Agent, OpenClaw, Claude Code or Codex without the rest of the repository.
- 107 API endpoints as CLI tools, including new tools: `uma`, `suspend`, `notation`, `running-trade`,
  `summary-stock-chart`, `summary-broker-chart`, `above-five-percent-chart`, `above-one-percent-chart`,
  `insider-chart`, `financial-chart`, `keystat-chart`, `batch-order-book`, `batch-intraday-data`,
  `batch-intraday-index`, `api-usage`, `usage-logs`, `watchlist-add`, `watchlist-update`,
  `watchlist-update-note`, `watchlist-delete`, `journal-add`, `journal-delete`, `trade-delete`.
- `--help <tool>` shows arguments, allowed values and an example for each tool.
- File-based LRU cache in the system temp directory (60 s, 5 s for realtime tools, max 300 files / 32 MiB),
  `--no-cache` and `INVEZGO_CACHE=0`; personal data is purged after successful changes.
- API key rotation on HTTP 429 with `INVEZGO_ADDITIONAL_API_KEYS`; per-minute limits block a key for one
  endpoint, monthly quota blocks the whole key, state is shared between runs.
- Argument validation (required, type, allowed values) before any request, and readable error messages.
- SKILL.md frontmatter for OpenClaw (`metadata.openclaw.requires`, `primaryEnv`) and Hermes
  (`required_environment_variables`, `metadata.hermes.tags`).
- Tests for the runner against a local mock API (`node --test test/run.test.mjs`).

### Changed
- `news` and `disclosure` use the dedicated `/analysis/news` and `/analysis/disclosure` endpoints.
- `shareholder-detail` filters by `code` or `name` query parameters.
- Tool arguments follow the API exactly; defaults are applied by the API instead of the script.
- The full API response is printed (pagination fields are no longer stripped).

### Removed
- `skills/_shared/` (each skill now ships its own runner).
- Tools whose endpoints are not part of the official API: `profile-*`, `watchlist-detail`,
  `journal-file-extract`, `journal-update-note`.
