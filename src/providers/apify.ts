import { ApifyClient } from "apify-client";
import { config } from "../config.js";
import { dedupeByHandle, normalizeToRawSignal } from "../pipeline/normalize.js";
import type { RawSignal, ScrapeOptions } from "../types.js";
import type { Provider } from "./types.js";

/**
 * Apify actor scrape.
 * new ApifyClient({ token }).actor(id).call(input)
 * then client.dataset(run.defaultDatasetId).listItems()
 */
export const apifyProvider: Provider = {
  name: "apify",
  async scrape(opts: ScrapeOptions): Promise<RawSignal[]> {
    if (!config.apifyToken) {
      throw new Error("APIFY_TOKEN is required for --provider apify");
    }

    const client = new ApifyClient({ token: config.apifyToken });
    const run = await client.actor(config.apifyActor).call({
      source_mode: "search",
      search_query: opts.query,
      max_items: opts.max,
      search_sort: "Latest",
    });

    if (!run?.defaultDatasetId) {
      throw new Error("Apify run completed without a defaultDatasetId");
    }

    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    const scrapedAt = new Date().toISOString();
    const signals: RawSignal[] = [];

    for (const item of items ?? []) {
      const normalized = normalizeToRawSignal(item, "apify", scrapedAt);
      if (normalized) signals.push(normalized);
    }

    return dedupeByHandle(signals).slice(0, opts.max);
  },
};
