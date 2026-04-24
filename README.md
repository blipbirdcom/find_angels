# xradar

Angel investor discovery agent — scrapes X/Twitter for active investors, filters them, and extracts contact info.

## How it works

1. `apify_scraper.py` — queries X via Apify and saves raw results to a CSV
2. `main.py` — loads a JSON dataset, filters legit investors, extracts emails from bios and websites, saves to a local db and json file.

## Stack

- `apify-client` — X/Twitter scraping via Apify actor
- `httpx` + `beautifulsoup4` — website scraping for email extraction
- `sqlite3` — local persistence
- `rich` — terminal UI
- `uv` — package manager

## Setup

**1. Clone and enter the project**

```bash
git clone <repo-url>
cd xradar
```

**2. Install dependencies**

```bash
uv sync
```

**3. Configure your Apify token**

Create `src/.env`:

```
APIFY_TOKEN=your_apify_api_token_here
```

Get your token at [apify.com](https://apify.com) → Settings → Integrations.

## Running

### Step 1 — Scrape X for investors

This hits the Apify actor and saves results to json file. Get those results from Apify Dashboard.

```bash
uv run src/apify_scraper.py
```


### Step 2 — Run the filtering pipeline

Loads a JSON dataset (default: `dataset.json`), filters investors, scrapes websites for emails, and saves to DB + JSON.

```bash
uv run -m src.main
```

You'll get an interactive menu:

```
1. Run pipeline on default dataset     # uses dataset.json
2. Run pipeline on custom dataset path # provide your own JSON path
3. View all processed investors from database
4. Exit
```

## Project Structure

```
xradar/
├── src/
│   ├── main.py           # CLI entrypoint + pipeline orchestration
│   ├── apify_scraper.py  # Apify-based X scraper
│   ├── scraper.py        # dataset loader + website email scraper
│   ├── filters.py        # bio/text filtering logic
│   ├── storage.py        # SQLite + JSON persistence
│   ├── config.py         # constants, keywords, thresholds
│   └── .env              # API keys (never commit this)
├── dataset.json          # raw input data
├── curated_investors.json
├── investors.db          # SQLite output
└── pyproject.toml
```

