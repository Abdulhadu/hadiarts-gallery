import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "@/lib/security-headers";

function directive(csp: string, name: string): string {
  return csp.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";
}

describe("contentSecurityPolicy", () => {
  it("lets the development server evaluate code, so pnpm dev pages become interactive", () => {
    expect(directive(contentSecurityPolicy("development"), "script-src")).toContain("'unsafe-eval'");
  });

  it("never allows eval in production", () => {
    expect(contentSecurityPolicy("production")).not.toContain("'unsafe-eval'");
  });

  it("allows browser uploads to Cloudinary and Cloudinary images in every mode", () => {
    for (const mode of ["development", "production"] as const) {
      const csp = contentSecurityPolicy(mode);
      expect(directive(csp, "connect-src")).toContain("https://api.cloudinary.com");
      expect(directive(csp, "img-src")).toContain("https://res.cloudinary.com");
      expect(directive(csp, "img-src")).toContain("blob:");
    }
  });
});

describe("securityHeaders", () => {
  it("includes the policy and the hardening headers", () => {
    const names = securityHeaders("production").map((h) => h.key);
    expect(names).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
