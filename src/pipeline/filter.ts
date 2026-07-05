import {
  config,
  INVESTOR_BIO_KEYWORDS,
  SCAM_BIO_KEYWORDS,
} from "../config.js";
import type { Investor, RawSignal } from "../types.js";

const EMAIL_REGEX =
  /[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/;

export function extractEmailFromText(text: string): string {
  if (!text) return "";
  const deobfuscated = text
    .replace(/\s*[\[(]at[\])]\s*/gi, "@")
    .replace(/\s*[\[(]dot[\])]\s*/gi, ".");
  const match = EMAIL_REGEX.exec(deobfuscated);
  return match?.[0] ?? "";
}

export type FilterResult = { ok: boolean; reason: string };

export function isLegitInvestor(signal: RawSignal): FilterResult {
  if (signal.followers < config.minFollowers) {
    return { ok: false, reason: "Too few followers" };
  }
  if (signal.following > config.maxFollowing) {
    return { ok: false, reason: "Following too many" };
  }
  if (signal.statuses < config.minStatuses) {
    return { ok: false, reason: "Too few statuses" };
  }

  if (signal.createdAt) {
    try {
      // Twitter style: "Thu Mar 17 03:16:39 +0000 2011"
      const yearMatch = /(\d{4})\s*$/.exec(signal.createdAt);
      if (yearMatch) {
        const year = Number(yearMatch[1]);
        if (year > config.maxAccountCreationYear) {
          return { ok: false, reason: "Account too new" };
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  const bio = signal.bio.toLowerCase();
  if (SCAM_BIO_KEYWORDS.some((kw) => bio.includes(kw))) {
    return { ok: false, reason: "Scam keyword in bio" };
  }
  if (!INVESTOR_BIO_KEYWORDS.some((kw) => bio.includes(kw))) {
    return { ok: false, reason: "No investor keyword in bio" };
  }

  return { ok: true, reason: "" };
}

export function applyFilter(signal: RawSignal): Investor {
  const { ok, reason } = isLegitInvestor(signal);
  const emailInBio = extractEmailFromText(signal.bio) || undefined;
  return {
    ...signal,
    emailInBio,
    finalEmail: emailInBio,
    filterPass: ok,
    filterReason: ok ? undefined : reason,
  };
}

export function filterSignals(signals: RawSignal[]): Investor[] {
  return signals.map(applyFilter);
}
