import { readFile } from "node:fs/promises";
import { dedupeByHandle, normalizeToRawSignal } from "../pipeline/normalize.js";
import type { RawSignal, ScrapeOptions } from "../types.js";
import type { Provider } from "./types.js";

export const jsonProvider: Provider = {
  name: "json",
  async scrape(opts: ScrapeOptions): Promise<RawSignal[]> {
    if (!opts.file) {
      throw new Error("json provider requires --file <path>");
    }
    const raw = await readFile(opts.file, "utf8");
    const data: unknown = JSON.parse(raw);
    const items = Array.isArray(data) ? data : [data];
    const signals: RawSignal[] = [];
    for (const item of items) {
      const normalized = normalizeToRawSignal(item, "json");
      if (normalized) signals.push(normalized);
    }
    return dedupeByHandle(signals).slice(0, opts.max);
  },
};
