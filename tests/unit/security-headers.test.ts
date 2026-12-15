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

describe("third parties in the policy", () => {
  it("names no Vercel hosts now that the site runs on Netlify", () => {
    expect(contentSecurityPolicy("production", { analytics: true })).not.toMatch(/vercel/);
  });

  it("allows Umami only when visit statistics are switched on", () => {
    const off = contentSecurityPolicy("production");
    const on = contentSecurityPolicy("production", { analytics: true });
    expect(off).not.toContain("umami");
    expect(directive(on, "script-src")).toContain("https://cloud.umami.is");
    expect(directive(on, "connect-src")).toContain("https://cloud.umami.is");
  });

  it("blocks plugins and embedded objects", () => {
    expect(directive(contentSecurityPolicy("production"), "object-src")).toBe("object-src 'none'");
  });
});

describe("securityHeaders", () => {
  it("asks search engines to skip preview and branch deploys", () => {
    const preview = securityHeaders("production", { noindex: true });
    expect(preview).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    expect(securityHeaders("production").map((h) => h.key)).not.toContain("X-Robots-Tag");
  });

  it("includes the policy and the hardening headers", () => {
    const names = securityHeaders("production").map((h) => h.key);
    expect(names).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "X-Frame-Options",
      ]),
    );
  });
});
