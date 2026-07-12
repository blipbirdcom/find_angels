import { readFile } from "node:fs/promises";
import { consola } from "consola";
import { enrichWithWebsiteEmails } from "../pipeline/email.js";
import { filterSignals } from "../pipeline/filter.js";
import { dedupeByHandle, normalizeToRawSignal } from "../pipeline/normalize.js";
import { writeJson } from "../lib/io.js";
import { upsertInvestors } from "../storage/db.js";
import type { RawSignal } from "../types.js";
import { RawSignalSchema } from "../types.js";

export async function enrichCommand(args: {
  in: string;
  out?: string;
  skipSites?: boolean;
  noDb?: boolean;
}): Promise<void> {
  const raw = JSON.parse(await readFile(args.in, "utf8")) as unknown;
  const items = Array.isArray(raw) ? raw : [raw];

  const signals: RawSignal[] = [];
  for (const item of items) {
    const parsed = RawSignalSchema.safeParse(item);
    if (parsed.success) {
      signals.push(parsed.data);
      continue;
    }
    const normalized = normalizeToRawSignal(item, "json");
    if (normalized) signals.push(normalized);
  }

  const deduped = dedupeByHandle(signals);
  consola.info(`Filtering ${deduped.length} signals…`);
  let investors = filterSignals(deduped);
  const passed = investors.filter((i) => i.filterPass);
  consola.info(`${passed.length} passed filters`);

  if (!args.skipSites) {
    consola.info("Scraping websites for emails…");
    investors = await enrichWithWebsiteEmails(investors);
  }

  const outPath = args.out ?? "output/curated.json";
  await writeJson(outPath, investors.filter((i) => i.filterPass));
  consola.success(`Wrote ${outPath}`);

  if (!args.noDb) {
    upsertInvestors(investors.filter((i) => i.filterPass));
    consola.success("Saved passed investors to SQLite");
  }
}
