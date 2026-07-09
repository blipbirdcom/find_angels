import { config } from "../config.js";
import { dedupeByHandle, normalizeToRawSignal } from "../pipeline/normalize.js";
import type { RawSignal, ScrapeOptions } from "../types.js";
import type { Provider } from "./types.js";

type TwitterApiSearchResponse = {
  tweets?: unknown[];
  has_next_page?: boolean;
  next_cursor?: string;
};

/**
 * twitterapi.io advanced search.
 * GET https://api.twitterapi.io/twitter/tweet/advanced_search
 * Header: X-API-Key
 * Params: query, queryType (Latest|Top), cursor
 * Author fields: author.userName, author.description, author.followers, ...
 */
export const twitterApiProvider: Provider = {
  name: "twitterapi",
  async scrape(opts: ScrapeOptions): Promise<RawSignal[]> {
    if (!config.twitterApiKey) {
      throw new Error("TWITTERAPI_IO_KEY is required for --provider twitterapi");
    }

    const signals: RawSignal[] = [];
    let cursor = "";
    const scrapedAt = new Date().toISOString();

    while (signals.length < opts.max) {
      const url = new URL("https://api.twitterapi.io/twitter/tweet/advanced_search");
      url.searchParams.set("query", opts.query);
      url.searchParams.set("queryType", "Latest");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await fetch(url, {
        headers: { "X-API-Key": config.twitterApiKey },
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`twitterapi.io error ${res.status}: ${body}`);
      }

      const data = (await res.json()) as TwitterApiSearchResponse;
      const tweets = data.tweets ?? [];
      if (tweets.length === 0) break;

      for (const tweet of tweets) {
        const normalized = normalizeToRawSignal(tweet, "twitterapi", scrapedAt);
        if (normalized) signals.push(normalized);
      }

      if (!data.has_next_page || !data.next_cursor) break;
      cursor = data.next_cursor;
    }

    return dedupeByHandle(signals).slice(0, opts.max);
  },
};
