---
name: invezgo-screener
description: Screen Indonesian stocks (IDX / BEI) with Invezgo screener formulas and ownership reports. Use when the user wants to find stocks matching criteria (price, volume, technical indicators, order book, broker flow), translate natural-language criteria into a screener formula, manage saved screener presets, or list insider transactions and major shareholders (above 5% or 1%).
version: 2.0.0
metadata: {"openclaw": {"requires": {"bins": ["node"], "env": ["INVEZGO_API_KEY"]}, "primaryEnv": "INVEZGO_API_KEY", "homepage": "https://invezgo.com"}, "hermes": {"tags": ["finance", "stocks", "indonesia", "screener"]}}
required_environment_variables:
  - name: INVEZGO_API_KEY
    prompt: "Invezgo API key (create one at https://invezgo.com/id/setting/api)"
---

# Invezgo Screener

Formula-based stock screening and ownership reports from the official Invezgo API.

## How to run

Run every command from this skill's directory (the folder that contains this file):

```bash
node scripts/run.mjs --list-tools
node scripts/run.mjs --help <tool>
node scripts/run.mjs screener 'formula=close > prev AND volume > 1000000'
```

Requirements: Node.js 18+ and the `INVEZGO_API_KEY` environment variable. If the key is missing, tell the
user to create one at https://invezgo.com/id/setting/api and store it in the agent's environment settings.
Never ask the user to paste the key into the chat and never print it.

## Workflow

1. Translate the request into the smallest valid formula. Read
   [references/formula-cheatsheet.md](references/formula-cheatsheet.md) first, and
   [references/formula-variables.md](references/formula-variables.md) for less common variables or functions.
2. Wrap the whole `formula=...` argument in single quotes.
3. Run `screener`. Restrict the universe with `category=` (for example `category=SYARIAH` or `category=LQ45`).
4. The `screener` endpoint allows about 1 request per minute. Get the formula right before running it and do
   not retry in a loop. If the API rejects the formula, read the error message, fix the formula, then retry once.
5. Results contain `code`, `matched` and one column per expression in the formula. Present the top results as a
   table and explain the criteria in plain language.
6. Confirm stock or broker codes with `search-stock` or `list-broker` when the user has not given them exactly.

## Tool map

| Question | Tools |
|---|---|
| Run a screen | `screener` |
| Saved presets | `screener-list`, `screener-save`, `screener-update`, `screener-delete` |
| Insider transactions | `insider`, `insider-chart` |
| Holders above 5% / 1% | `above-five-percent`, `above-five-percent-chart`, `above-one-percent`, `above-one-percent-chart`, `shareholder-high` |
| Lookups | `list-stock`, `list-broker`, `list-index`, `search-stock` |
| API quota | `api-usage`, `usage-logs` |

Ask the user for confirmation before `screener-save`, `screener-update` or `screener-delete`.

Exact arguments and examples: [references/tool-reference.md](references/tool-reference.md).
