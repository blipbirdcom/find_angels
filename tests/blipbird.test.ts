import { afterEach, expect, it, vi } from "vitest";
import { config } from "../src/config.js";
import { createProvider } from "../src/providers/index.js";

const opts = { query: "funding & seed", max: 5 };
const provider = createProvider("blipbird");
vi.mock("../src/config.js", () => ({
  config: { twitterApiKey: "legacy", blipbirdApiKey: "test-only" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  config.blipbirdApiKey = "test-only";
});

it("preserves provenance, follows the cursor once and stops on a repeated cursor", async () => {
  const page = (userName: string) => Response.json({
    tweets: [{ author: { userName } }],
    has_next_page: true,
    next_cursor: "a+b",
  });
  const request = vi.fn().mockResolvedValueOnce(page("one")).mockResolvedValueOnce(page("two"));
  vi.stubGlobal("fetch", request);

  const rows = await provider.scrape(opts);
  expect(rows.map(({ handle, provider }) => [handle, provider])).toEqual([
    ["one", "blipbird"],
    ["two", "blipbird"],
  ]);
  expect(request).toHaveBeenCalledTimes(2);
  const [url, init] = request.mock.calls[0];
  expect(url.origin + url.pathname).toBe("https://api.blipbird.com/twitter/tweet/advanced_search");
  expect(url.searchParams.get("query")).toBe(opts.query);
  expect(url.searchParams.get("queryType")).toBe("Latest");
  expect(init).toMatchObject({ redirect: "error", headers: { "X-API-Key": "test-only" } });
  expect(request.mock.calls[1][0].searchParams.get("cursor")).toBe("a+b");
});

it("never borrows the legacy key or retries with another provider", async () => {
  const request = vi.fn().mockResolvedValue(new Response("private detail", { status: 429 }));
  vi.stubGlobal("fetch", request);
  config.blipbirdApiKey = "";
  await expect(provider.scrape(opts)).rejects.toThrow("BLIPBIRD_API_KEY");
  expect(request).not.toHaveBeenCalled();
  config.blipbirdApiKey = "test-only";
  await expect(provider.scrape(opts)).rejects.toThrow(/^blipbird search failed \(HTTP 429\)$/);
  expect(request).toHaveBeenCalledTimes(1);
});
