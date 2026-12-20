import { config } from "../config.js";
import { dedupeByHandle, normalizeToRawSignal } from "../pipeline/normalize.js";
import type { RawSignal, ScrapeOptions } from "../types.js";
import type { Provider } from "./types.js";

type TwitterApiSearchResponse = {
  tweets?: unknown[];
  has_next_page?: boolean;
  next_cursor?: string;
};

export const blipbirdProvider: Provider = {
  name: "blipbird",
  scrape: (opts) => search("blipbird", opts),
};

export const twitterApiProvider: Provider = {
  name: "twitterapi",
  scrape: (opts) => search("twitterapi", opts),
};

async function search(provider: "twitterapi" | "blipbird", opts: ScrapeOptions): Promise<RawSignal[]> {
  const blipbird = provider === "blipbird";
  const key = blipbird ? config.blipbirdApiKey : config.twitterApiKey;
  if (!key) {
    const variable = blipbird ? "BLIPBIRD_API_KEY" : "TWITTERAPI_IO_KEY";
    throw new Error(`${variable} is required for --provider ${provider}`);
  }

  const origin = blipbird ? "https://api.blipbird.com" : "https://api.twitterapi.io";
  const seen = new Set<string>();
  const signals: RawSignal[] = [];
  let cursor = "";
  const scrapedAt = new Date().toISOString();

  while (signals.length < opts.max) {
    const url = new URL("/twitter/tweet/advanced_search", origin);
    url.searchParams.set("query", opts.query);
    url.searchParams.set("queryType", "Latest");
    if (cursor) url.searchParams.set("cursor", cursor);

    const res = await fetch(url, {
      redirect: "error",
      headers: { "X-API-Key": key },
    });

    if (!res.ok) {
      throw new Error(`${provider} search failed (HTTP ${res.status})`);
    }

    const data = (await res.json()) as TwitterApiSearchResponse;
    const tweets = data.tweets ?? [];
    if (tweets.length === 0) break;

    for (const tweet of tweets) {
      const normalized = normalizeToRawSignal(tweet, provider, scrapedAt);
      if (normalized) signals.push(normalized);
    }

    if (!data.has_next_page || !data.next_cursor) break;
    if (seen.has(data.next_cursor)) break;
    seen.add(data.next_cursor);
    cursor = data.next_cursor;
  }

  return dedupeByHandle(signals).slice(0, opts.max);
}
