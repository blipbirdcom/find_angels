import { describe, expect, it } from "vitest";
import {
  decodeCloudflareEmail,
  extractEmailsFromHtml,
  isValidEmail,
} from "../src/pipeline/email.js";

describe("isValidEmail", () => {
  it("accepts normal emails", () => {
    expect(isValidEmail("hi@fund.com")).toBe(true);
  });

  it("rejects asset-looking addresses", () => {
    expect(isValidEmail("cdn.com/logo.png")).toBe(false);
    expect(isValidEmail("file@cdn.com.png")).toBe(false);
  });

  it("rejects junk domains", () => {
    expect(isValidEmail("a@example.com")).toBe(false);
  });
});

describe("decodeCloudflareEmail", () => {
  it("decodes a known cfemail payload", () => {
    // XOR key 0x12, encoding of "a@b.co"
    const plain = "a@b.co";
    const key = 0x12;
    let encoded = key.toString(16).padStart(2, "0");
    for (const ch of plain) {
      encoded += (ch.charCodeAt(0) ^ key).toString(16).padStart(2, "0");
    }
    expect(decodeCloudflareEmail(encoded)).toBe(plain);
  });
});

describe("extractEmailsFromHtml", () => {
  it("finds mailto links", () => {
    const html = `<html><a href="mailto:hello@angels.io?subject=hi">email</a></html>`;
    expect(extractEmailsFromHtml(html)).toContain("hello@angels.io");
  });

  it("finds obfuscated text emails", () => {
    const html = `<p>Contact founders[at]venture[dot]com</p>`;
    expect(extractEmailsFromHtml(html)).toContain("founders@venture.com");
  });

  it("finds cloudflare protected emails", () => {
    const plain = "hi@fund.com";
    const key = 0xab;
    let encoded = key.toString(16).padStart(2, "0");
    for (const ch of plain) {
      encoded += (ch.charCodeAt(0) ^ key).toString(16).padStart(2, "0");
    }
    const html = `<span data-cfemail="${encoded}"></span>`;
    expect(extractEmailsFromHtml(html)).toContain(plain);
  });
});
