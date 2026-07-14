import { consola } from "consola";
import { writeCsv, writeJson } from "../lib/io.js";
import { listInvestors, rowToInvestor } from "../storage/db.js";

export async function exportCommand(args: {
  format?: string;
  out?: string;
  all?: boolean;
}): Promise<void> {
  const format = (args.format ?? "json").toLowerCase();
  if (format !== "json" && format !== "csv") {
    throw new Error(`Unsupported format: ${format}. Use json or csv.`);
  }

  const rows = listInvestors({ passedOnly: !args.all });
  const investors = rows.map(rowToInvestor);
  const outPath = args.out ?? `output/export.${format}`;

  if (format === "csv") {
    await writeCsv(outPath, investors);
  } else {
    await writeJson(outPath, investors);
  }

  consola.success(`Exported ${investors.length} investors to ${outPath}`);
}
