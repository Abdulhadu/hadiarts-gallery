import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

const cachedPages = [
  "src/app/(site)/page.tsx",
  "src/app/(site)/about/page.tsx",
  "src/app/(site)/pricing/page.tsx",
  "src/app/(site)/commission/page.tsx",
  "src/app/(site)/virtual-gallery/page.tsx",
  "src/app/(site)/art/[slug]/page.tsx",
  "src/app/(site)/gallery/page.tsx",
  "src/app/(site)/[category]/page.tsx",
  "src/app/(site)/gallery/after/[cursor]/page.tsx",
  "src/app/(site)/[category]/after/[cursor]/page.tsx",
];

describe("pages stay cached for a day", () => {
  it.each(cachedPages)("%s revalidates once a day", (path) => {
    expect(existsSync(path)).toBe(true);
    expect(read(path)).toMatch(/export const revalidate = 86400;/);
  });

  it.each(["src/app/(site)/gallery/page.tsx", "src/app/(site)/[category]/page.tsx"])(
    "%s does not read the query string, which would render it on every visit",
    (path) => {
      expect(read(path)).not.toMatch(/searchParams/);
    },
  );
});

describe("on-demand revalidation", () => {
  it.each(["src/app/(site)/[category]/page.tsx", "src/app/(site)/[category]/after/[cursor]/page.tsx"])(
    "%s keeps dynamic params on, since revalidatePath on a route with them off answers 404 (NoFallbackError)",
    (path) => {
      expect(read(path)).not.toMatch(/dynamicParams = false/);
    },
  );
});

describe("deploys", () => {
  it("runs CI on pushes to main and develop", () => {
    expect(read(".github/workflows/ci.yml")).toMatch(/branches: \[main, develop\]/);
  });

  it("deploys develop as a free branch preview and only main to production", () => {
    const deploy = read(".github/workflows/deploy.yml");
    expect(deploy).toMatch(/branches: \[main, develop\]/);
    expect(deploy).toMatch(/--alias develop --context branch-deploy/);
    const productionStep = deploy.split("--alias develop")[0];
    expect(productionStep).toMatch(/--prod/);
    expect(deploy.split("--alias develop")[1]).not.toMatch(/--prod/);
  });

  it("does not run production migrations from a preview build", () => {
    const toml = read("netlify.toml");
    expect(toml).toMatch(/\[context\.branch-deploy\]\s+command = "next build"/);
    expect(toml).toMatch(/\[context\.deploy-preview\]\s+command = "next build"/);
  });
});
