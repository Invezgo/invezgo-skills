---
name: invezgo-data
description: Fetch Indonesian stock market data (IDX / BEI) from the official Invezgo API. Use when the user asks about Indonesian stocks, indexes or brokers - company profiles, prices and charts, realtime order book, running trade and intraday data, top gainers/losers, foreign and retail flow, broker summary and accumulation (bandarmologi), shareholders and ownership, financial statements and key statistics, news, disclosures, corporate actions, sector rotation, or community posts.
version: 2.0.0
metadata: {"openclaw": {"requires": {"bins": ["node"], "env": ["INVEZGO_API_KEY"]}, "primaryEnv": "INVEZGO_API_KEY", "homepage": "https://invezgo.com"}, "hermes": {"tags": ["finance", "stocks", "indonesia", "idx"]}}
required_environment_variables:
  - name: INVEZGO_API_KEY
    prompt: "Invezgo API key (create one at https://invezgo.com/id/setting/api)"
---

# Invezgo Data

Public Indonesian stock market data from the official Invezgo API.

## How to run

Run every command from this skill's directory (the folder that contains this file):

```bash
node scripts/run.mjs --list-tools          # all tools
node scripts/run.mjs --help <tool>         # arguments of one tool
node scripts/run.mjs <tool> key=value ...  # call the API, prints JSON
```

Requirements: Node.js 18+ and the `INVEZGO_API_KEY` environment variable. If the key is missing, tell the
user to create one at https://invezgo.com/id/setting/api and store it in the agent's environment settings.
Never ask the user to paste the key into the chat and never print it.

## Workflow

1. Pick the narrowest tool for the question (see the map below). Use `--help <tool>` when unsure about arguments.
2. Confirm unknown codes first: `search-stock query=...` for stock codes, `list-broker` for broker codes,
   `list-index` for index codes.
3. Dates use `YYYY-MM-DD` and should be trading days. End-of-day data is available after 18:00 WIB.
   Datetime fields ending in `Z` are WIB wall-clock time (UTC+7); do not convert them.
4. Summarize the JSON for the user (tables, key numbers, short insight). Do not paste raw JSON unless asked.
5. On an error, read the message printed by the script; it explains the cause and the fix.

## Tool map

| Question | Tools |
|---|---|
| Find a stock, broker, index or user | `search`, `search-stock`, `search-user`, `list-stock`, `list-broker`, `list-index` |
| Company profile and status | `information`, `notation`, `uma`, `suspend` |
| Daily market movers | `top-change`, `top-foreign`, `top-accumulation`, `top-ritel` |
| Price history and charts | `chart`, `chart-multi-time`, `chart-indicator`, `index-chart`, `price-diary`, `price-seasonal` |
| Realtime and intraday | `order-book`, `running-trade`, `queue`, `intraday`, `intraday-data`, `intraday-index`, `price-table`, `time-table` |
| Many stocks in one request | `batch-order-book`, `batch-intraday-data`, `batch-intraday-index` (codes separated by `\|` or comma) |
| Broker flow / bandarmologi | `summary-stock`, `summary-broker`, `summary-stock-chart`, `summary-broker-chart`, `inventory-stock`, `inventory-broker`, `momentum`, `intraday-inventory`, `sankey`, `broker-stalker`, `broker-stalker-list` |
| Sectors | `sector-stalker`, `sector-rotation` |
| Ownership | `shareholder`, `shareholder-number`, `shareholder-ksei`, `shareholder-detail`, `shareholder-one-detail`, `shareholder-high`, `shareholder-relation`, `shareholder-classification`, `shareholder-classify-table` |
| Insider and major holders | `insider`, `insider-chart`, `above-five-percent`, `above-five-percent-chart`, `above-one-percent`, `above-one-percent-chart` |
| Fundamentals | `financial`, `financial-chart`, `keystat`, `keystat-chart` |
| News and events | `news`, `disclosure`, `calendar` |
| Community | `posts-list`, `posts-category`, `posts-space`, `posts-space-category`, `posts-detail`, `posts-comment`, `posts-like`, `posts-favorite`, `posts-vote` |
| API quota | `api-usage`, `usage-logs` |

Exact arguments and examples: [references/tool-reference.md](references/tool-reference.md).

## Notes

- Paginated tools return `page`, `totalPage` and `nextPage`; pass `page=<nextPage>` to continue.
- Responses are cached for 60 seconds (5 seconds for realtime tools). Add `--no-cache` for fresh data.
- Optional `INVEZGO_ADDITIONAL_API_KEYS` (comma-separated) lets the script switch keys automatically on HTTP 429.
