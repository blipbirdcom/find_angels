import type { ProviderName, RawSignal } from "../types.js";
import { RawSignalSchema } from "../types.js";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function stripAt(handle: string): string {
  return handle.replace(/^@/, "").trim();
}

function websiteFromEntities(user: Record<string, unknown>): string | undefined {
  const entities = asRecord(user.entities);
  const urlBlock = asRecord(entities.url);
  const urls = Array.isArray(urlBlock.urls) ? urlBlock.urls : [];
  if (urls.length > 0) {
    const first = asRecord(urls[0]);
    const expanded = asString(first.expanded_url || first.expandedUrl);
    if (expanded) return expanded;
  }
  const direct = asString(user.url || user.website || user.External_Link);
  return direct || undefined;
}

/** Normalize heterogeneous provider / fixture payloads into RawSignal. */
export function normalizeToRawSignal(
  raw: unknown,
  provider: ProviderName,
  scrapedAt = new Date().toISOString(),
): RawSignal | null {
  const item = asRecord(raw);
  const user = asRecord(
    item.user || item.author || item.User || item.user_info || item,
  );

  const handle = stripAt(
    asString(
      user.handle ||
        user.userName ||
        user.screen_name ||
        user.UserScreenName ||
        user.username ||
        user.Twitter_Handle ||
        item.handle ||
        item.Twitter_Handle ||
        item.username,
    ),
  );

  if (!handle) return null;

  const signal: RawSignal = {
    handle,
    name: asString(user.name || user.Name || item.name || item.Name),
    bio: asString(
      user.description ||
        user.bio ||
        user.Bio ||
        user.Description ||
        item.bio ||
        item.Bio ||
        item.description,
    ),
    followers: asNumber(
      user.followers_count ??
        user.followers ??
        user.Followers ??
        item.followers ??
        item.followers_count ??
        item.Followers,
    ),
    following: asNumber(
      user.friends_count ?? user.following ?? item.following ?? item.friends_count,
    ),
    statuses: asNumber(
      user.statuses_count ?? user.statusesCount ?? item.statuses ?? item.statuses_count,
    ),
    createdAt:
      asString(
        user.created_at || user.createdAt || item.createdAt || item.account_created_at,
      ) || undefined,
    website: websiteFromEntities(user) || websiteFromEntities(item) || undefined,
    tweetText:
      asString(
        item.tweetText ||
          item.tweet_text ||
          item.full_text ||
          item.Text ||
          item.text ||
          item.Found_Via_Tweet,
      ) || undefined,
    tweetUrl:
      asString(item.tweetUrl || item.tweet_url || item.url || item.Profile_URL) || undefined,
    provider,
    scrapedAt: asString(item.scrapedAt, scrapedAt),
  };

  const parsed = RawSignalSchema.safeParse(signal);
  return parsed.success ? parsed.data : null;
}

/** Dedupe by handle, keeping the profile with the highest follower count. */
export function dedupeByHandle(signals: RawSignal[]): RawSignal[] {
  const map = new Map<string, RawSignal>();
  for (const s of signals) {
    const key = s.handle.toLowerCase();
    const existing = map.get(key);
    if (!existing || s.followers > existing.followers) {
      map.set(key, s);
    }
  }
  return [...map.values()].sort((a, b) => b.followers - a.followers);
}
