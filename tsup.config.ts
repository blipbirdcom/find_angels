import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/cli.ts"],
  format: ["esm"],
  target: "node22",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  banner: {
    js: "#!/usr/bin/env node",
  },
  // better-sqlite3 is a native addon — keep external
  external: ["better-sqlite3", "apify-client"],
  async onSuccess() {
    const { cpSync, mkdirSync } = await import("node:fs");
    mkdirSync("dist/fixtures", { recursive: true });
    cpSync("fixtures/sample-signals.json", "dist/fixtures/sample-signals.json");
  },
});
