import { afterEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { isPublicDeploy } from "@/lib/deploy-context";

const original = process.env.CONTEXT;

afterEach(() => {
  if (original === undefined) delete process.env.CONTEXT;
  else process.env.CONTEXT = original;
});

describe("isPublicDeploy", () => {
  it("treats the Netlify production deploy and non-Netlify builds as public", () => {
    expect(isPublicDeploy("production")).toBe(true);
    expect(isPublicDeploy(undefined)).toBe(true);
  });

  it("treats preview and branch deploys as private", () => {
    expect(isPublicDeploy("deploy-preview")).toBe(false);
    expect(isPublicDeploy("branch-deploy")).toBe(false);
  });
});

describe("robots.txt", () => {
  it("lets search engines crawl the public site but not admin", () => {
    delete process.env.CONTEXT;
    const rules = robots().rules as { allow?: string; disallow?: string[] }[];
    expect(rules[0]).toMatchObject({ allow: "/", disallow: ["/admin", "/api"] });
  });

  it("blocks everything on a preview deploy", () => {
    process.env.CONTEXT = "deploy-preview";
    const result = robots();
    expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
    expect(result.sitemap).toBeUndefined();
  });
});
