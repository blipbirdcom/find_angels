import { defineCommand, runMain } from "citty";
import { demoCommand } from "./commands/demo.js";
import { enrichCommand } from "./commands/enrich.js";
import { exportCommand } from "./commands/export.js";
import { listCommand } from "./commands/list.js";
import { runCommand } from "./commands/run.js";
import { scrapeCommand } from "./commands/scrape.js";

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return fallback;
}

function strOpt(value: unknown): string | undefined {
  if (typeof value === "string" && value.length > 0) return value;
  return undefined;
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}

const main = defineCommand({
  meta: {
    name: "find-angels",
    version: "0.1.0",
    description: "Discover angel investors on X — scrape, filter, enrich contacts",
  },
  subCommands: {
    scrape: defineCommand({
      meta: {
        name: "scrape",
        description: "Scrape investor signals from a provider",
      },
      args: {
        provider: {
          type: "string",
          description: "apify | blipbird | twitterapi | json",
          required: true,
        },
        query: {
          type: "string",
          description: "X advanced search query",
        },
        max: {
          type: "string",
          description: "Max unique handles",
          default: "200",
        },
        file: {
          type: "string",
          description: "Input JSON path (json provider)",
        },
        out: {
          type: "string",
          description: "Output JSON path",
        },
      },
      async run({ args }) {
        await scrapeCommand({
          provider: str(args.provider),
          query: strOpt(args.query),
          max: str(args.max, "200"),
          file: strOpt(args.file),
          out: strOpt(args.out),
        });
      },
    }),
    enrich: defineCommand({
      meta: {
        name: "enrich",
        description: "Filter + email-enrich an existing signals JSON file",
      },
      args: {
        in: {
          type: "string",
          description: "Input JSON path",
          required: true,
        },
        out: {
          type: "string",
          description: "Output curated JSON path",
        },
        "skip-sites": {
          type: "boolean",
          description: "Skip website email scraping",
          default: false,
        },
        "no-db": {
          type: "boolean",
          description: "Do not write to SQLite",
          default: false,
        },
      },
      async run({ args }) {
        await enrichCommand({
          in: str(args.in),
          out: strOpt(args.out),
          skipSites: bool(args["skip-sites"]),
          noDb: bool(args["no-db"]),
        });
      },
    }),
    run: defineCommand({
      meta: {
        name: "run",
        description: "Full pipeline: scrape → filter → enrich → store",
      },
      args: {
        provider: {
          type: "string",
          description: "apify | blipbird | twitterapi | json",
          required: true,
        },
        query: {
          type: "string",
          description: "X advanced search query",
        },
        max: {
          type: "string",
          description: "Max unique handles",
          default: "200",
        },
        file: {
          type: "string",
          description: "Input JSON path (json provider)",
        },
        out: {
          type: "string",
          description: "Output curated JSON path",
        },
        "skip-sites": {
          type: "boolean",
          description: "Skip website email scraping",
          default: false,
        },
        "no-db": {
          type: "boolean",
          description: "Do not write to SQLite",
          default: false,
        },
      },
      async run({ args }) {
        await runCommand({
          provider: str(args.provider),
          query: strOpt(args.query),
          max: str(args.max, "200"),
          file: strOpt(args.file),
          out: strOpt(args.out),
          skipSites: bool(args["skip-sites"]),
          noDb: bool(args["no-db"]),
        });
      },
    }),
    list: defineCommand({
      meta: {
        name: "list",
        description: "List investors from the local SQLite database",
      },
      args: {
        all: {
          type: "boolean",
          description: "Include filtered-out rows",
          default: false,
        },
      },
      async run({ args }) {
        await listCommand({ all: bool(args.all) });
      },
    }),
    export: defineCommand({
      meta: {
        name: "export",
        description: "Export DB investors to JSON or CSV",
      },
      args: {
        format: {
          type: "string",
          description: "json | csv",
          default: "json",
        },
        out: {
          type: "string",
          description: "Output path",
        },
        all: {
          type: "boolean",
          description: "Include filtered-out rows",
          default: false,
        },
      },
      async run({ args }) {
        await exportCommand({
          format: str(args.format, "json"),
          out: strOpt(args.out),
          all: bool(args.all),
        });
      },
    }),
    demo: defineCommand({
      meta: {
        name: "demo",
        description: "Zero-key offline demo using bundled fixture data",
      },
      async run() {
        await demoCommand();
      },
    }),
  },
});

runMain(main);
