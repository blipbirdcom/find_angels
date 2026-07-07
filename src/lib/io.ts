import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Investor, RawSignal } from "../types.js";

export async function writeJson(path: string, data: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function investorsToCsv(investors: Investor[]): string {
  const headers = [
    "handle",
    "name",
    "followers",
    "finalEmail",
    "website",
    "bio",
    "filterPass",
    "filterReason",
    "provider",
  ];
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.join(",")];
  for (const inv of investors) {
    lines.push(
      [
        inv.handle,
        inv.name,
        inv.followers,
        inv.finalEmail ?? "",
        inv.website ?? "",
        inv.bio,
        inv.filterPass,
        inv.filterReason ?? "",
        inv.provider,
      ]
        .map(escape)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export async function writeCsv(path: string, investors: Investor[]): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, investorsToCsv(investors), "utf8");
}

export function formatSignalTable(rows: Array<RawSignal | Investor>, limit = 20): string {
  const slice = rows.slice(0, limit);
  const lines = [
    `${"Handle".padEnd(20)} ${"Followers".padStart(9)}  ${"Email".padEnd(28)} Name`,
    "-".repeat(80),
  ];
  for (const r of slice) {
    const email = "finalEmail" in r ? (r.finalEmail ?? "—") : "—";
    lines.push(
      `@${r.handle.padEnd(19)} ${String(r.followers).padStart(9)}  ${email.padEnd(28)} ${r.name.slice(0, 30)}`,
    );
  }
  if (rows.length > limit) {
    lines.push(`… and ${rows.length - limit} more`);
  }
  return lines.join("\n");
}
