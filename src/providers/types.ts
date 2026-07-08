import type { ProviderName, RawSignal, ScrapeOptions } from "../types.js";

export interface Provider {
  name: ProviderName;
  scrape(opts: ScrapeOptions): Promise<RawSignal[]>;
}
