import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { consola } from "consola";
import { formatSignalTable, writeJson } from "../lib/io.js";
import { enrichWithWebsiteEmails } from "../pipeline/email.js";
import { filterSignals } from "../pipeline/filter.js";
import { createProvider } from "../providers/index.js";
import { upsertInvestors } from "../storage/db.js";

function resolveFixture(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, "fixtures", "sample-signals.json"),
    join(here, "..", "fixtures", "sample-signals.json"),
    join(here, "..", "..", "fixtures", "sample-signals.json"),
    join(process.cwd(), "fixtures", "sample-signals.json"),
  ];
  for (const path of candidates) {
    if (existsSync(path)) return path;
  }
  throw new Error(
    `Could not find fixtures/sample-signals.json. Looked in:\n${candidates.join("\n")}`,
  );
}

/** Zero-key offline demo: fixture → filter → (skip live sites) → DB + table. */
export async function demoCommand(): Promise<void> {
  const fixture = resolveFixture();
  consola.info(`Demo using fixture: ${fixture}`);

  const provider = createProvider("json");
  const signals = await provider.scrape({
    query: "",
    max: 1000,
    file: fixture,
  });

  let investors = filterSignals(signals);
  investors = await enrichWithWebsiteEmails(investors, { skipNetwork: true });

  const passed = investors.filter((i) => i.filterPass);
  const failed = investors.filter((i) => !i.filterPass);

  await writeJson("output/demo-curated.json", passed);
  upsertInvestors(passed);

  consola.success(
    `Demo done: ${passed.length} passed, ${failed.length} filtered out (saved to DB + output/demo-curated.json)`,
  );
  if (passed.length > 0) {
    consola.box(formatSignalTable(passed));
  }
  if (failed.length > 0) {
    consola.info("Filtered out:");
    for (const f of failed.slice(0, 5)) {
      consola.log(`  @${f.handle} — ${f.filterReason}`);
    }
  }
}
