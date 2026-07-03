import Database from "better-sqlite3";
import { config } from "../config.js";
import type { Investor } from "../types.js";

let db: Database.Database | null = null;

export function getDb(dbPath = config.dbPath): Database.Database {
  if (db && db.name === dbPath) return db;
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS investors (
      handle TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      followers INTEGER NOT NULL DEFAULT 0,
      following INTEGER NOT NULL DEFAULT 0,
      statuses INTEGER NOT NULL DEFAULT 0,
      created_at TEXT,
      website TEXT,
      tweet_text TEXT,
      tweet_url TEXT,
      provider TEXT NOT NULL,
      scraped_at TEXT NOT NULL,
      email_in_bio TEXT,
      email_from_site TEXT,
      final_email TEXT,
      filter_pass INTEGER NOT NULL DEFAULT 0,
      filter_reason TEXT
    )
  `);
  return db;
}

export function upsertInvestors(investors: Investor[], dbPath?: string): void {
  const database = getDb(dbPath);
  const stmt = database.prepare(`
    INSERT INTO investors (
      handle, name, bio, followers, following, statuses, created_at, website,
      tweet_text, tweet_url, provider, scraped_at,
      email_in_bio, email_from_site, final_email, filter_pass, filter_reason
    ) VALUES (
      @handle, @name, @bio, @followers, @following, @statuses, @createdAt, @website,
      @tweetText, @tweetUrl, @provider, @scrapedAt,
      @emailInBio, @emailFromSite, @finalEmail, @filterPass, @filterReason
    )
    ON CONFLICT(handle) DO UPDATE SET
      name = excluded.name,
      bio = excluded.bio,
      followers = excluded.followers,
      following = excluded.following,
      statuses = excluded.statuses,
      created_at = excluded.created_at,
      website = excluded.website,
      tweet_text = excluded.tweet_text,
      tweet_url = excluded.tweet_url,
      provider = excluded.provider,
      scraped_at = excluded.scraped_at,
      email_in_bio = COALESCE(NULLIF(excluded.email_in_bio, ''), investors.email_in_bio),
      email_from_site = COALESCE(NULLIF(excluded.email_from_site, ''), investors.email_from_site),
      final_email = COALESCE(NULLIF(excluded.final_email, ''), investors.final_email),
      filter_pass = excluded.filter_pass,
      filter_reason = excluded.filter_reason
  `);

  const tx = database.transaction((rows: Investor[]) => {
    for (const inv of rows) {
      stmt.run({
        handle: inv.handle,
        name: inv.name,
        bio: inv.bio,
        followers: inv.followers,
        following: inv.following,
        statuses: inv.statuses,
        createdAt: inv.createdAt ?? null,
        website: inv.website ?? null,
        tweetText: inv.tweetText ?? null,
        tweetUrl: inv.tweetUrl ?? null,
        provider: inv.provider,
        scrapedAt: inv.scrapedAt,
        emailInBio: inv.emailInBio ?? null,
        emailFromSite: inv.emailFromSite ?? null,
        finalEmail: inv.finalEmail ?? null,
        filterPass: inv.filterPass ? 1 : 0,
        filterReason: inv.filterReason ?? null,
      });
    }
  });

  tx(investors);
}

export type InvestorRow = {
  handle: string;
  name: string;
  bio: string;
  followers: number;
  following: number;
  statuses: number;
  created_at: string | null;
  website: string | null;
  tweet_text: string | null;
  tweet_url: string | null;
  provider: string;
  scraped_at: string;
  email_in_bio: string | null;
  email_from_site: string | null;
  final_email: string | null;
  filter_pass: number;
  filter_reason: string | null;
};

export function listInvestors(opts?: {
  passedOnly?: boolean;
  dbPath?: string;
}): InvestorRow[] {
  const database = getDb(opts?.dbPath);
  if (opts?.passedOnly) {
    return database
      .prepare(
        "SELECT * FROM investors WHERE filter_pass = 1 ORDER BY followers DESC",
      )
      .all() as InvestorRow[];
  }
  return database
    .prepare("SELECT * FROM investors ORDER BY followers DESC")
    .all() as InvestorRow[];
}

export function clearInvestors(dbPath?: string): void {
  getDb(dbPath).exec("DELETE FROM investors");
}

export function rowToInvestor(row: InvestorRow): Investor {
  return {
    handle: row.handle,
    name: row.name,
    bio: row.bio,
    followers: row.followers,
    following: row.following,
    statuses: row.statuses,
    createdAt: row.created_at ?? undefined,
    website: row.website ?? undefined,
    tweetText: row.tweet_text ?? undefined,
    tweetUrl: row.tweet_url ?? undefined,
    provider: row.provider as Investor["provider"],
    scrapedAt: row.scraped_at,
    emailInBio: row.email_in_bio ?? undefined,
    emailFromSite: row.email_from_site ?? undefined,
    finalEmail: row.final_email ?? undefined,
    filterPass: Boolean(row.filter_pass),
    filterReason: row.filter_reason ?? undefined,
  };
}
