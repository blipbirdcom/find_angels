import { consola } from "consola";
import { formatSignalTable } from "../lib/io.js";
import { listInvestors, rowToInvestor } from "../storage/db.js";

export async function listCommand(args: {
  all?: boolean;
}): Promise<void> {
  const rows = listInvestors({ passedOnly: !args.all });
  if (rows.length === 0) {
    consola.warn("Database is empty. Run `find-angels demo` or `find-angels run` first.");
    return;
  }
  const investors = rows.map(rowToInvestor);
  consola.info(`${investors.length} investors`);
  consola.log(formatSignalTable(investors, 50));
}
