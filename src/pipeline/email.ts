import * as cheerio from "cheerio";
import pLimit from "p-limit";
import {
  config,
  CONTACT_PAGE_PATHS,
  JUNK_EMAIL_DOMAINS,
  SKIP_DOMAINS,
} from "../config.js";
import type { Investor } from "../types.js";

const EMAIL_REGEX =
  /[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g;
const ASSET_EXT_RE =
  /\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|woff|woff2|ttf|eot|map|json|xml|txt|pdf)$/i;

export function isValidEmail(email: string): boolean {
  if (ASSET_EXT_RE.test(email)) return false;
  const [local, domain] = email.split("@");
  if (!local || !domain || !domain.includes(".")) return false;
  if (JUNK_EMAIL_DOMAINS.has(domain.toLowerCase())) return false;
  if (/^\d+$/.test(local) || local.length < 2) return false;
  return true;
}

export function decodeCloudflareEmail(encoded: string): string {
  try {
    const r = Number.parseInt(encoded.slice(0, 2), 16);
    let email = "";
    for (let i = 2; i < encoded.length; i += 2) {
      email += String.fromCharCode(Number.parseInt(encoded.slice(i, i + 2), 16) ^ r);
    }
    return email;
  } catch {
    return "";
  }
}

export function extractEmailsFromHtml(html: string): string[] {
  const results: string[] = [];
  const deobfuscated = html
    .replace(/\s*[\[(]at[\])]\s*/gi, "@")
    .replace(/\s*[\[(]dot[\])]\s*/gi, ".");

  for (const match of deobfuscated.matchAll(EMAIL_REGEX)) {
    if (isValidEmail(match[0])) results.push(match[0]);
  }

  const $ = cheerio.load(html);
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (href.toLowerCase().startsWith("mailto:")) {
      const email = href.slice(7).split("?")[0]?.trim() ?? "";
      if (isValidEmail(email)) results.push(email);
    }
  });

  $("[data-cfemail]").each((_, el) => {
    const encoded = $(el).attr("data-cfemail") ?? "";
    const decoded = decodeCloudflareEmail(encoded);
    if (isValidEmail(decoded)) results.push(decoded);
  });

  return [...new Set(results)];
}

function shouldSkipUrl(url: string): boolean {
  return SKIP_DOMAINS.some((domain) => url.includes(domain));
}

export async function scrapeWebsiteForEmail(url: string): Promise<string | undefined> {
  if (!url || shouldSkipUrl(url)) return undefined;

  const base = url.replace(/\/$/, "");
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.siteScrapeTimeoutMs);

  try {
    for (const path of CONTACT_PAGE_PATHS) {
      const target = base + path;
      try {
        const resp = await fetch(target, {
          headers,
          signal: controller.signal,
          redirect: "follow",
        });
        if (resp.status !== 200 && resp.status !== 403) continue;
        const html = await resp.text();
        const emails = extractEmailsFromHtml(html);
        if (emails[0]) return emails[0];
      } catch {
        continue;
      }
    }
  } finally {
    clearTimeout(timer);
  }

  return undefined;
}

export async function enrichWithWebsiteEmails(
  investors: Investor[],
  opts?: { concurrency?: number; skipNetwork?: boolean },
): Promise<Investor[]> {
  if (opts?.skipNetwork) return investors;

  const needsScrape = investors.filter(
    (inv) => inv.filterPass && !inv.emailInBio && inv.website,
  );
  if (needsScrape.length === 0) return investors;

  const limit = pLimit(opts?.concurrency ?? config.emailConcurrency);
  const emailByHandle = new Map<string, string>();

  await Promise.all(
    needsScrape.map((inv) =>
      limit(async () => {
        const email = await scrapeWebsiteForEmail(inv.website!);
        if (email) emailByHandle.set(inv.handle, email);
      }),
    ),
  );

  return investors.map((inv) => {
    const fromSite = emailByHandle.get(inv.handle);
    if (!fromSite) return inv;
    return {
      ...inv,
      emailFromSite: fromSite,
      finalEmail: inv.finalEmail || fromSite,
    };
  });
}
