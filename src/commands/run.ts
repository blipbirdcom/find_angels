import { consola } from "consola";
import { DEFAULT_SEARCH_QUERY } from "../config.js";
import { formatSignalTable, writeJson } from "../lib/io.js";
import { enrichWithWebsiteEmails } from "../pipeline/email.js";
import { filterSignals } from "../pipeline/filter.js";
import { createProvider } from "../providers/index.js";
import { upsertInvestors } from "../storage/db.js";
import type { ProviderName } from "../types.js";
import { ProviderNameSchema } from "../types.js";

export async function runCommand(args: {
  provider: string;
  query?: string;
  max?: string | number;
  file?: string;
  out?: string;
  skipSites?: boolean;
  noDb?: boolean;
}): Promise<void> {
  const providerName = ProviderNameSchema.parse(args.provider) as ProviderName;
  const max = Number(args.max ?? 200);
  const query = args.query ?? DEFAULT_SEARCH_QUERY;
  const provider = createProvider(providerName);

  consola.info(`Running pipeline via ${providerName}…`);
  const signals = await provider.scrape({ query, max, file: args.file });
  consola.success(`Scraped ${signals.length} unique signals`);

  let investors = filterSignals(signals);
  const passed = investors.filter((i) => i.filterPass);
  consola.info(`${passed.length}/${investors.length} passed filters`);

  if (!args.skipSites) {
    consola.info("Enriching emails from websites…");
    investors = await enrichWithWebsiteEmails(investors);
  }

  const curated = investors.filter((i) => i.filterPass);
  const outPath = args.out ?? "output/curated.json";
  await writeJson(outPath, curated);
  consola.success(`Wrote ${outPath}`);

  if (!args.noDb) {
    upsertInvestors(curated);
    consola.success("Saved to SQLite");
  }

  if (curated.length > 0) {
    consola.box(formatSignalTable(curated));
  }
}
