import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { jsonProvider } from "../src/providers/json.js";

describe("jsonProvider", () => {
  it("loads and normalizes the sample fixture", async () => {
    const file = join(process.cwd(), "fixtures", "sample-signals.json");
    const signals = await jsonProvider.scrape({ query: "", max: 100, file });
    expect(signals.length).toBeGreaterThan(0);
    expect(signals.every((s) => s.handle && s.provider === "json")).toBe(true);
    expect(signals.some((s) => s.handle === "demo_angel")).toBe(true);
  });

  it("requires --file", async () => {
    await expect(jsonProvider.scrape({ query: "", max: 10 })).rejects.toThrow(/--file/);
  });
});
