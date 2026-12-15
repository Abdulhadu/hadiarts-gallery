import { describe, expect, it, vi } from "vitest";
import { clientIp, GUARD_RULES } from "@/modules/security/request-guard";

describe("clientIp", () => {
  it("prefers the address Netlify saw the visitor connect from", () => {
    const h = new Headers({ "x-nf-client-connection-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1, 10.0.0.1" });
    expect(clientIp(h)).toBe("203.0.113.9");
  });

  it("falls back to the first forwarded address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": " 198.51.100.1 , 10.0.0.1" }))).toBe("198.51.100.1");
  });

  it("uses one shared bucket when no address is known", () => {
    expect(clientIp(new Headers())).toBe("unknown");
  });

  it("never lets a long header become a huge key", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "a".repeat(500) })).length).toBeLessThanOrEqual(64);
  });
});

describe("guard rules", () => {
  it("keeps sign-in links well under the email provider's daily cap", () => {
    expect(GUARD_RULES.signin.limit).toBeLessThanOrEqual(5);
    expect(GUARD_RULES.signinIp.limit).toBeLessThanOrEqual(10);
    expect(GUARD_RULES.contact.limit).toBeLessThanOrEqual(5);
    expect(GUARD_RULES.photo.limit).toBeLessThanOrEqual(10);
    expect(GUARD_RULES.order.limit).toBeLessThanOrEqual(5);
  });
});

describe("allowRequest in test mode", () => {
  it("skips the database only when RATE_LIMITS is off, never because of a test key alone", async () => {
    vi.resetModules();
    const hit = vi.fn(async () => false);
    vi.doMock("@/modules/security/rate-limit", () => ({ hitRateLimit: hit }));
    vi.doMock("@/db/client", () => ({ db: () => ({}) }));
    const { allowRequest } = await import("@/modules/security/request-guard");
    process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";
    delete process.env.RATE_LIMITS;
    expect(await allowRequest("contact", "203.0.113.9")).toBe(false);
    expect(hit).toHaveBeenCalledOnce();
    process.env.RATE_LIMITS = "off";
    expect(await allowRequest("contact", "203.0.113.9")).toBe(true);
    expect(hit).toHaveBeenCalledOnce();
    delete process.env.RATE_LIMITS;
  });
});
