import { describe, expect, it } from "vitest";
import { launchProblems, launchWarnings } from "@/lib/launch-check";

const good = {
  NEXT_PUBLIC_SITE_URL: "https://hadiarts-gallery.netlify.app",
  NEXT_PUBLIC_WHATSAPP_NUMBER: "923137707410",
  DATABASE_URL: "postgres://u:p@ep-x.neon.tech/db",
  DATABASE_URL_UNPOOLED: "postgres://u:p@ep-x.neon.tech/db",
  CLOUDINARY_CLOUD_NAME: "demo",
  CLOUDINARY_API_KEY: "123",
  CLOUDINARY_API_SECRET: "abc",
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "HadiArts Gallery <hello@hadiarts.com>",
  ADMIN_EMAIL: "owner@example.com",
  AUTH_SECRET: "x".repeat(32),
  AUTH_URL: "https://hadiarts-gallery.netlify.app",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAA",
  TURNSTILE_SECRET_KEY: "0x4AAAAAAAsecret",
  INVOICE_PAYONEER_EMAIL: "pay@example.com",
};

describe("launchProblems", () => {
  it("passes a complete production setup", () => {
    expect(launchProblems(good)).toEqual([]);
  });

  it("names every missing setting without showing any value", () => {
    const { DATABASE_URL: _d, AUTH_SECRET: _a, ...rest } = good;
    const problems = launchProblems(rest);
    expect(problems.join(" ")).toMatch(/DATABASE_URL/);
    expect(problems.join(" ")).toMatch(/AUTH_SECRET/);
    expect(problems.join(" ")).not.toMatch(/re_123|0x4AAAAAAAsecret/);
  });

  it("refuses Turnstile test keys, which would switch off spam and rate-limit protection", () => {
    expect(launchProblems({ ...good, TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA" })).toContainEqual(
      expect.stringMatching(/TURNSTILE_SECRET_KEY/),
    );
    expect(launchProblems({ ...good, NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA" })).toContainEqual(
      expect.stringMatching(/NEXT_PUBLIC_TURNSTILE_SITE_KEY/),
    );
  });

  it("refuses emails that would only be written to the log", () => {
    expect(launchProblems({ ...good, EMAIL_TRANSPORT: "log" })).toContainEqual(
      expect.stringMatching(/EMAIL_TRANSPORT/),
    );
  });

  it("refuses a short sign-in secret", () => {
    expect(launchProblems({ ...good, AUTH_SECRET: "short" })).toContainEqual(expect.stringMatching(/AUTH_SECRET/));
  });

  it("needs AUTH_URL on the same address as the site, so sign-in links cannot point elsewhere", () => {
    const { AUTH_URL: _u, ...rest } = good;
    expect(launchProblems(rest)).toContainEqual(expect.stringMatching(/AUTH_URL/));
    expect(launchProblems({ ...good, AUTH_URL: "https://evil.example" })).toContainEqual(
      expect.stringMatching(/AUTH_URL/),
    );
  });

  it("names settings whose value is not usable, such as a hidden or quoted database address, without showing it", () => {
    const masked = launchProblems({ ...good, DATABASE_URL: "************", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "******" });
    expect(masked).toContainEqual("DATABASE_URL is not a valid address");
    expect(masked).toContainEqual("NEXT_PUBLIC_TURNSTILE_SITE_KEY does not look like a Cloudflare site key");
    expect(masked.join(" ")).not.toContain("****");
    expect(launchProblems({ ...good, DATABASE_URL_UNPOOLED: '"postgres://u:p@h/db"' })).toContainEqual(
      "DATABASE_URL_UNPOOLED is not a valid address",
    );
  });

  it("refuses a site address that is not https", () => {
    expect(launchProblems({ ...good, NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toContainEqual(
      expect.stringMatching(/NEXT_PUBLIC_SITE_URL/),
    );
  });

  it("warns, without blocking, when the invoice has no way to pay or emails use the test sender", () => {
    const { INVOICE_PAYONEER_EMAIL: _p, ...rest } = good;
    expect(launchProblems(rest)).toEqual([]);
    expect(launchWarnings(rest)).toContainEqual(expect.stringMatching(/INVOICE_/));
    expect(launchWarnings({ ...rest, INVOICE_BANK_IBAN: "PK00" })).toEqual([]);
    expect(launchWarnings({ ...good, EMAIL_FROM: "HadiArts Gallery <onboarding@resend.dev>" })).toContainEqual(
      expect.stringMatching(/EMAIL_FROM/),
    );
  });

  it("refuses rate limits that are switched off", () => {
    expect(launchProblems({ ...good, RATE_LIMITS: "off" })).toContainEqual(expect.stringMatching(/RATE_LIMITS/));
  });
});
