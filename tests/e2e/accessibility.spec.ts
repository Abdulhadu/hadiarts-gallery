import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl } from "./helpers/admin-session";
import { mockTurnstile } from "./helpers/commission-mocks";

const pages = [
  "/",
  "/gallery",
  "/portraits",
  "/abstract",
  "/nature",
  "/virtual-gallery",
  "/commission",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/policies/shipping",
  "/policies/refunds",
  "/policies/privacy",
  "/policies/terms",
  "/admin/sign-in",
];

for (const path of pages) {
  test(`${path} has no accessibility problems axe can find`, async ({ page }) => {
    await mockTurnstile(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude("iframe")
      .analyze();
    const problems = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
    expect(problems).toEqual([]);
  });
}

async function scan(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
}

test.describe("pages that need a painting", () => {
  test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");
  const slug = `qa-a11y-${randomUUID().slice(0, 8)}`;
  let t: TestDb;

  test.beforeAll(async () => {
    t = await createTestDb(e2eDatabaseUrl!);
    await t.insertProductRow({ slug, title: "Accessibility sample", category: "nature", status: "published" });
    await t.insertMedia(slug, [{ cloudinaryId: "t_/a11y", sortOrder: 1, kind: "main", width: 900, height: 1200 }]);
  });

  test.afterAll(async () => {
    await t?.deleteProductsWhereSlugStarts(slug);
    await t?.cleanup();
  });

  test("a painting page has no accessibility problems axe can find", async ({ page }) => {
    await page.goto(`/art/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name: "Accessibility sample" })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });
});

test("the open phone menu has no accessibility problems axe can find", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone menu");
  await page.goto("/");
  await page.getByRole("button", { name: /menu/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await scan(page)).toEqual([]);
});
