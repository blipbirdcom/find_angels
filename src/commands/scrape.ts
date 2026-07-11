import { consola } from "consola";
import { DEFAULT_SEARCH_QUERY } from "../config.js";
import { writeJson } from "../lib/io.js";
import { createProvider } from "../providers/index.js";
import type { ProviderName } from "../types.js";
import { ProviderNameSchema } from "../types.js";

export async function scrapeCommand(args: {
  provider: string;
  query?: string;
  max?: string | number;
  file?: string;
  out?: string;
}): Promise<void> {
  const providerName = ProviderNameSchema.parse(args.provider) as ProviderName;
  const max = Number(args.max ?? 200);
  const query = args.query ?? DEFAULT_SEARCH_QUERY;
  const provider = createProvider(providerName);

  consola.info(`Scraping via ${providerName} (max=${max})…`);
  const signals = await provider.scrape({
    query,
    max,
    file: args.file,
  });
  consola.success(`Got ${signals.length} unique signals`);

  const outPath = args.out ?? `output/raw-${providerName}.json`;
  await writeJson(outPath, signals);
  consola.success(`Wrote ${outPath}`);
}
