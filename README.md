# uk-land-registry-price-mcp

A small **MCP server** that gives AI agents (Claude, Codex, Cursor, …) **UK sold house prices** — HM Land Registry *Price Paid Data*, open data, **uncapped**, filterable by postcode / town / county / year. Backed by an [Apify actor](https://apify.com/vladignatyev).

One tool: **`get_uk_sold_prices`**. Modes — `monitor` (newest sold), `bulk` (per year, filterable), `postcodes` (full history per postcode). Each record: price, date, postcode, full address, property type, tenure, new-build flag, category.

---

## Prerequisite — Apify token
Get a free token: https://console.apify.com/account/integrations → it goes in `APIFY_TOKEN`. You pay only your own Apify usage.

## TL;DR (CLI — one command, no install, no file editing)
```bash
# Claude Code
claude mcp add uk-land-registry-price -s user -e APIFY_TOKEN=apify_api_... -- npx -y uk-land-registry-price-mcp
# OpenAI Codex (recent versions)
codex mcp add uk-land-registry-price --env APIFY_TOKEN=apify_api_... -- npx -y uk-land-registry-price-mcp
```
`npx -y` fetches the package on demand — nothing is installed, and the command writes the config for you.

> **Why any config at all?** MCP has no global auto-discovery. The client launches the server as a subprocess on demand, so it must be told once: the command to run + your `APIFY_TOKEN` (your secret — not baked into a public package). The `mcp add` command stores that for you. Only **Claude Desktop** (GUI, no add-command) needs you to edit the JSON below.

## Add to Claude — Desktop app
Edit `claude_desktop_config.json` (Settings → Developer → Edit Config), then restart Claude:
```json
{
  "mcpServers": {
    "uk-land-registry-price": {
      "command": "npx",
      "args": ["-y", "uk-land-registry-price-mcp"],
      "env": { "APIFY_TOKEN": "apify_api_..." }
    }
  }
}
```

## Add to Claude — Code (CLI)
One command (user scope = available in all projects):
```bash
claude mcp add uk-land-registry-price -s user \
  -e APIFY_TOKEN=apify_api_... \
  -- npx -y uk-land-registry-price-mcp
```
Verify: `claude mcp list` → should show `uk-land-registry-price`. In a session, `/mcp` lists its tools.

## Add to OpenAI Codex (CLI)
Add to `~/.codex/config.toml`:
```toml
[mcp_servers.uk-land-registry-price]
command = "npx"
args = ["-y", "uk-land-registry-price-mcp"]
env = { APIFY_TOKEN = "apify_api_..." }
```
(Equivalent one-liner on recent Codex: `codex mcp add uk-land-registry-price --env APIFY_TOKEN=apify_api_... -- npx -y uk-land-registry-price-mcp`.) Restart Codex; the `get_uk_sold_prices` tool is available.

## Add to Cursor
`.cursor/mcp.json` (project) or global MCP settings:
```json
{ "mcpServers": { "uk-land-registry-price": { "command": "npx", "args": ["-y", "uk-land-registry-price-mcp"], "env": { "APIFY_TOKEN": "apify_api_..." } } } }
```

## Other MCP clients (generic)
Any stdio MCP client: command `npx`, args `["-y","uk-land-registry-price-mcp"]`, env `APIFY_TOKEN`. Or run the binary directly: `APIFY_TOKEN=... npx -y uk-land-registry-price-mcp`.

---

## For AI agents (tool spec)
Call the tool **`get_uk_sold_prices`** with these arguments (all optional; sensible defaults):

| arg | type | notes |
|-----|------|-------|
| `mode` | `"monitor"` \| `"bulk"` \| `"postcodes"` | default `bulk`. monitor=newest sold; bulk=per year; postcodes=full history per postcode |
| `years` | string[] | bulk mode, e.g. `["2025"]`; `"complete"` = full ~28M-row history |
| `postcodes` | string[] | postcodes mode, e.g. `["SW1A 1AA"]` |
| `county` | string | UPPERCASE, e.g. `"GREATER LONDON"` |
| `town` | string | UPPERCASE, e.g. `"LONDON"` |
| `district` | string | UPPERCASE local-authority district |
| `postcodeArea` | string | prefix, e.g. `"SW1A"`, `"M"` |
| `propertyType` | `"detached"`\|`"semi-detached"`\|`"terraced"`\|`"flat"`\|`"other"` | |
| `minPrice` / `maxPrice` | number | £ |
| `fromDate` / `toDate` | string | `YYYY-MM-DD` |
| `maxItems` | number | 1–2000, default 100 |

**Returns:** JSON array of sold-transaction records, each:
`{ id, price (£ int), date (YYYY-MM-DD), postcode, propertyType, isNewBuild (bool), tenure (Freehold|Leasehold), paon, saon, street, locality, town, district, county, category }`

**Example calls:**
```json
{ "mode": "bulk", "years": ["2025"], "county": "GREATER MANCHESTER", "minPrice": 500000, "maxItems": 500 }
{ "mode": "postcodes", "postcodes": ["SW1A 1AA"] }
{ "mode": "monitor", "postcodeArea": "M", "maxItems": 200 }
```
**Agent notes:** prices are GBP; `county`/`town` match the source's UPPERCASE values; results are not a complete record of all sales (PPD scope). Every record carries an OGL attribution string — keep it if you redistribute.

---

## Run locally
```bash
npm install && npm run build
APIFY_TOKEN=apify_api_... node dist/index.js   # stdio MCP server
```

## How it works
The tool runs an Apify actor (`run-sync-get-dataset-items`) with your `APIFY_TOKEN` and returns the rows.

## More property-data tools / managed feeds
**👉 [apify.com/vladignatyev](https://apify.com/vladignatyev)** — run this + listing scrapers for 8 countries, hosted. Managed feeds: [LinkedIn](https://www.linkedin.com/in/vignatyev/) · [request data](https://forms.gle/CPmQGP6bsmtA7woe6)

## Licence
MIT (code). UK sold-price **data** is HM Land Registry Price Paid Data under the Open Government Licence v3.0 — *"Contains HM Land Registry data © Crown copyright and database right 2026."*
