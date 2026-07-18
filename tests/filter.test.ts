import { describe, expect, it } from "vitest";
import {
  applyFilter,
  extractEmailFromText,
  isLegitInvestor,
} from "../src/pipeline/filter.js";
import type { RawSignal } from "../src/types.js";

function signal(partial: Partial<RawSignal>): RawSignal {
  return {
    handle: "tester",
    name: "Tester",
    bio: "Angel investor writing checks at pre-seed",
    followers: 2000,
    following: 500,
    statuses: 300,
    createdAt: "Mon Jan 01 00:00:00 +0000 2018",
    provider: "json",
    scrapedAt: "2024-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("isLegitInvestor", () => {
  it("passes a clear angel profile", () => {
    expect(isLegitInvestor(signal({})).ok).toBe(true);
  });

  it("rejects too few followers", () => {
    expect(isLegitInvestor(signal({ followers: 10 })).reason).toBe("Too few followers");
  });

  it("rejects scam bios", () => {
    expect(
      isLegitInvestor(signal({ bio: "crypto signal 100x guaranteed profit" })).reason,
    ).toBe("Scam keyword in bio");
  });

  it("rejects missing investor keywords", () => {
    expect(isLegitInvestor(signal({ bio: "building cool products" })).reason).toBe(
      "No investor keyword in bio",
    );
  });

  it("rejects accounts that are too new", () => {
    expect(
      isLegitInvestor(signal({ createdAt: "Wed Jan 01 00:00:00 +0000 2025" })).reason,
    ).toBe("Account too new");
  });
});

describe("extractEmailFromText", () => {
  it("extracts plain emails", () => {
    expect(extractEmailFromText("reach me at hello@fund.com")).toBe("hello@fund.com");
  });

  it("handles [at]/[dot] obfuscation", () => {
    expect(extractEmailFromText("hello[at]fund[dot]com")).toBe("hello@fund.com");
  });
});

describe("applyFilter", () => {
  it("attaches bio email and filterPass", () => {
    const inv = applyFilter(
      signal({ bio: "Angel investor | pitch[at]me.com" }),
    );
    expect(inv.filterPass).toBe(true);
    expect(inv.emailInBio).toBe("pitch@me.com");
    expect(inv.finalEmail).toBe("pitch@me.com");
  });
});
