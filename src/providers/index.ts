import type { ProviderName } from "../types.js";
import { apifyProvider } from "./apify.js";
import { jsonProvider } from "./json.js";
import type { Provider } from "./types.js";
import { blipbirdProvider, twitterApiProvider } from "./twitterapi.js";

export type { Provider } from "./types.js";

export function createProvider(name: ProviderName): Provider {
  switch (name) {
    case "apify":
      return apifyProvider;
    case "blipbird":
      return blipbirdProvider;
    case "twitterapi":
      return twitterApiProvider;
    case "json":
      return jsonProvider;
    default: {
      const _exhaustive: never = name;
      throw new Error(`Unknown provider: ${_exhaustive}`);
    }
  }
}
