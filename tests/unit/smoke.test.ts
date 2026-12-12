import { describe, expect, it } from "vitest";
import { pageProblems, redirectProblems, SMOKE_PATHS } from "@/modules/ops/smoke";

function res(status: number, headers: Record<string, string> = {}, body = "") {
  return new Response(body, { status, headers });
}

const secure = {
  "content-security-policy": "default-src 'self'",
  "strict-transport-security": "max-age=63072000",
  "x-content-type-options": "nosniff",
};

describe("smoke checks", () => {
  it("covers every public page plus the sitemap, robots.txt and the auth endpoint", () => {
    expect(SMOKE_PATHS).toEqual(
      expect.arrayContaining(["/", "/commission", "/sitemap.xml", "/robots.txt", "/api/auth/session"]),
    );
  });

  it("passes a healthy page", () => {
    expect(pageProblems("/", res(200, secure))).toEqual([]);
  });

  it("reports a page that does not load", () => {
    expect(pageProblems("/gallery", res(500, secure))).toEqual(["/gallery returned 500"]);
  });

  it("reports missing security headers and a leaked framework header", () => {
    const problems = pageProblems("/", res(200, { "x-powered-by": "Next.js" }));
    expect(problems).toEqual(
      expect.arrayContaining([
        "/ is missing content-security-policy",
        "/ is missing strict-transport-security",
        "/ is missing x-content-type-options",
        "/ sends x-powered-by",
      ]),
    );
  });

  it("reports a preview-only noindex header on the live site", () => {
    expect(pageProblems("/", res(200, { ...secure, "x-robots-tag": "noindex, nofollow" }))).toEqual([
      "/ tells search engines not to index it",
    ]);
  });

  it("expects admin pages to send visitors to sign in", () => {
    expect(
      redirectProblems("/admin", res(307, { location: "https://x.netlify.app/admin/sign-in?callbackUrl=%2Fadmin" })),
    ).toEqual([]);
    expect(redirectProblems("/admin", res(200))).toEqual(["/admin did not redirect to sign in (status 200)"]);
  });
});
