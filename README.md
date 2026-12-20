# find-angels

CLI to discover **angel investors on X** — scrape signals, filter noise, enrich emails.

```bash
npx find-angels demo
```

No API keys required for the demo. Uses a bundled fixture, runs the filter pipeline, and prints a table.

## Why

Founders waste hours hunting angels who actually write checks. `find-angels` turns public X search signals into a curated contact list:

1. **Scrape** investor chatter via Apify, Blipbird, or your own JSON export
2. **Filter** bots, crypto spam, and low-signal accounts
3. **Enrich** emails from bios + personal websites
4. **Store** results in local SQLite / JSON / CSV

## Install

```bash
# from source
git clone https://github.com/<you>/find_angels.git
cd find_angels
npm install
npm run build

# run
node dist/cli.js --help
# or during development
npm run dev -- demo
```

Requires **Node 22+**.

## Quick start

### Offline demo (no keys)

```bash
npm run demo
# → output/demo-curated.json + investors.db
node dist/cli.js list
```

### Full pipeline with a JSON export

```bash
node dist/cli.js run --provider json --file ./fixtures/sample-signals.json --skip-sites
```

### Live scrape (needs a key)

```bash
cp .env.example .env
# set BLIPBIRD_API_KEY for the example below

node dist/cli.js run --provider blipbird --max 100
# or
node dist/cli.js run --provider apify --max 200
```

## Commands

| Command | Purpose |
|---|---|
| `scrape` | Pull raw signals from a provider |
| `enrich` | Filter + email-enrich an existing JSON file |
| `run` | scrape → filter → enrich → SQLite |
| `list` | Print investors from the DB |
| `export` | Write DB to JSON or CSV |
| `demo` | Zero-key offline walkthrough |

```bash
find-angels scrape  --provider blipbird --max 200 --out raw.json
find-angels enrich  --in raw.json --out curated.json
find-angels run     --provider apify --max 500
find-angels run     --provider json --file ./data.json
find-angels list
find-angels export  --format csv --out angels.csv
find-angels demo
```

## Providers

| Provider | Env var | Notes |
|---|---|---|
| `json` | — | Bring your own export / fixture |
| `blipbird` | `BLIPBIRD_API_KEY` | X advanced search (Latest) |
| `twitterapi` | `TWITTERAPI_IO_KEY` | Legacy option. [TwitterAPI.io](https://twitterapi.io/) shut down on 2026-12-19. |

Blipbird is opt-in. Search is billed per post returned, including posts filtered out or deduplicated locally. `--max` limits output, not the cost of a full page. To avoid live requests, use `--provider json` with a fixture.
| `apify` | `APIFY_TOKEN` | Actor via `FIND_ANGELS_APIFY_ACTOR` (default `altimis/scweet`) |

Default search query:

```
("angel investor" OR "seed round") ("check size" OR "pitch deck" OR "DM me") -crypto -nft -web3
```

Override with `--query '…'`.

## Config

See [`.env.example`](.env.example). Useful knobs:

- `FIND_ANGELS_DB` — SQLite path (default `./investors.db`)
- `FIND_ANGELS_MIN_FOLLOWERS` / `MAX_FOLLOWING` / `MIN_STATUSES`
- `FIND_ANGELS_EMAIL_CONCURRENCY`

## Ethics / ToS

- Use public data only and respect provider rate limits and terms.
- Do not spam people. This tool finds contacts; **you** are responsible for outreach.
- Prefer opt-in channels when possible.

## Stack

TypeScript · citty · cheerio · better-sqlite3 · zod · vitest · Apify / Blipbird

## Development history

The TypeScript rewrite replaced the original Python prototype with a pluggable provider CLI.

## License

MIT
