import { config as loadDotenv } from "dotenv";
import { resolve } from "node:path";

loadDotenv();

export const DEFAULT_SEARCH_QUERY =
  '("angel investor" OR "seed round") ("check size" OR "pitch deck" OR "DM me") -crypto -nft -web3';

export const config = {
  apifyToken: process.env.APIFY_TOKEN ?? "",
  blipbirdApiKey: process.env.BLIPBIRD_API_KEY?.trim() ?? "",
  twitterApiKey: process.env.TWITTERAPI_IO_KEY ?? "",
  dbPath: resolve(process.env.FIND_ANGELS_DB ?? "./investors.db"),
  apifyActor: process.env.FIND_ANGELS_APIFY_ACTOR ?? "altimis/scweet",
  minFollowers: Number(process.env.FIND_ANGELS_MIN_FOLLOWERS ?? 500),
  maxFollowing: Number(process.env.FIND_ANGELS_MAX_FOLLOWING ?? 30000),
  minStatuses: Number(process.env.FIND_ANGELS_MIN_STATUSES ?? 50),
  maxAccountCreationYear: Number(process.env.FIND_ANGELS_MAX_ACCOUNT_YEAR ?? 2024),
  siteScrapeTimeoutMs: Number(process.env.FIND_ANGELS_SITE_TIMEOUT_MS ?? 10_000),
  emailConcurrency: Number(process.env.FIND_ANGELS_EMAIL_CONCURRENCY ?? 10),
};

export const INVESTOR_BIO_KEYWORDS = [
  "angel",
  "investor",
  "venture",
  "vc ",
  " vc",
  "seed fund",
  "backing founders",
  "writing checks",
  "portfolio",
  "scout",
  "operator-investor",
  "fund",
  "investing",
  "pre-seed",
  "early stage",
  "early-stage",
] as const;

export const SCAM_BIO_KEYWORDS = [
  "crypto signal",
  "forex signal",
  "binary option",
  "nft drop",
  "dm for promo",
  "follow back",
  "gain followers",
  "buy followers",
  "investment returns",
  "guaranteed profit",
  "100x",
  "pump",
  "airdrop",
  "giveaway bot",
  "onlyfans",
] as const;

export const CONTACT_PAGE_PATHS = ["", "/contact", "/about", "/about-us", "/contact-us"] as const;

export const SKIP_DOMAINS = [
  "twitter.com",
  "x.com",
  "linkedin.com",
  "instagram.com",
  "facebook.com",
  "youtube.com",
  "t.co",
  "bit.ly",
  "linktr.ee",
] as const;

export const JUNK_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "sentry.io",
  "domain.com",
  "wixpress.com",
  "squarespace.com",
]);
