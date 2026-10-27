---
name: invezgo-personal-trading
description: Read and manage the user's own Invezgo account data - watchlists and watchlist groups, portfolio, trading journal, realized trades and profit/loss, and live formula alerts. Use when the user asks about "my portfolio", "my watchlist", "my trades", "my journal", PnL or win rate, or wants to add, update or delete their watchlist items, journal entries, notes or alerts.
version: 2.0.0
metadata: {"openclaw": {"requires": {"bins": ["node"], "env": ["INVEZGO_API_KEY"]}, "primaryEnv": "INVEZGO_API_KEY", "homepage": "https://invezgo.com"}, "hermes": {"tags": ["finance", "stocks", "indonesia", "portfolio"]}}
required_environment_variables:
  - name: INVEZGO_API_KEY
    prompt: "Invezgo API key of your own account (create one at https://invezgo.com/id/setting/api)"
---

# Invezgo Personal Trading

Account-specific data for the owner of `INVEZGO_API_KEY`.

## How to run

Run every command from this skill's directory (the folder that contains this file):

```bash
node scripts/run.mjs --list-tools
node scripts/run.mjs --help <tool>
node scripts/run.mjs portfolio-summary
```

Requirements: Node.js 18+ and the `INVEZGO_API_KEY` environment variable of the user's own account. If the
key is missing, tell the user to create one at https://invezgo.com/id/setting/api and store it in the agent's
environment settings. Never ask the user to paste the key into the chat and never print it.

## Rules

1. Use this skill only for the user's own account data, never for general market questions (use
   `invezgo-data` for those).
2. **Always ask for explicit confirmation before any tool that changes data**: `*-add`, `*-create`, `*-update`,
   `*-update-note`, `*-delete`, `alert-*` except `alert-list` and `alert-test`. Show what will be sent first.
3. IDs for update and delete come from the list tools (`watchlist`, `watchlist-group-list`, `journal`, `trade`,
   `alert-list`). Never guess an ID.
4. Use explicit date ranges (`from=YYYY-MM-DD to=YYYY-MM-DD`) for journal and trade tools.
5. Answer with insight, not raw JSON: holdings, allocation, profit/loss, win rate, biggest winners and losers,
   journal patterns, or alert status.

## Tool map

| Question | Tools |
|---|---|
| Portfolio | `portfolio`, `portfolio-summary` |
| Journal | `journal`, `journal-summary`, `journal-add`, `journal-delete` |
| Realized trades and PnL | `trade`, `trade-summary`, `trade-summary-chart`, `trade-update-note`, `trade-delete` |
| Watchlists | `watchlist`, `watchlist-add`, `watchlist-update`, `watchlist-update-note`, `watchlist-delete` |
| Watchlist groups | `watchlist-group-list`, `watchlist-group-create`, `watchlist-group-update`, `watchlist-group-delete` |
| Alerts | `alert-list`, `alert-test`, `alert-create`, `alert-update`, `alert-delete` |
| Lookups | `list-stock`, `list-broker`, `list-index`, `search-stock` |
| API quota | `api-usage`, `usage-logs` |

Exact arguments and examples: [references/tool-reference.md](references/tool-reference.md).
Alert and screener formulas follow the same syntax as the `invezgo-screener` skill.
