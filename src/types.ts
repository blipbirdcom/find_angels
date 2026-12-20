import { z } from "zod";

export const ProviderNameSchema = z.enum(["apify", "twitterapi", "blipbird", "json"]);
export type ProviderName = z.infer<typeof ProviderNameSchema>;

export const RawSignalSchema = z.object({
  handle: z.string().min(1),
  name: z.string().default(""),
  bio: z.string().default(""),
  followers: z.number().int().nonnegative().default(0),
  following: z.number().int().nonnegative().default(0),
  statuses: z.number().int().nonnegative().default(0),
  createdAt: z.string().optional(),
  website: z.string().optional(),
  tweetText: z.string().optional(),
  tweetUrl: z.string().optional(),
  provider: ProviderNameSchema,
  scrapedAt: z.string(),
});

export type RawSignal = z.infer<typeof RawSignalSchema>;

export const InvestorSchema = RawSignalSchema.extend({
  emailInBio: z.string().optional(),
  emailFromSite: z.string().optional(),
  finalEmail: z.string().optional(),
  filterPass: z.boolean(),
  filterReason: z.string().optional(),
});

export type Investor = z.infer<typeof InvestorSchema>;

export type ScrapeOptions = {
  query: string;
  max: number;
  /** Required for json provider */
  file?: string;
};
