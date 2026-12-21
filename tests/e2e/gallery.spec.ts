import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sql } from "drizzle-orm";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";
import { refreshCachedPages } from "./helpers/refresh-page";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const live = `qa-gallery-${run}-live`;
const draft = `qa-gallery-${run}-draft`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
  await t.insertProductRow({ slug: live, title: `Gallery live ${run}`, category: "portraits", status: "published" });
  await t.insertProductRow({ slug: draft, title: `Gallery draft ${run}`, category: "portraits", status: "draft" });
  await t.db.execute(sql`update products set story = 'Painted on a windy morning.' where slug = ${live}`);
  await t.insertMedia(live, [
    { cloudinaryId: "t_/gallery-tall", sortOrder: 1, kind: "main", width: 900, height: 1400 },
    { cloudinaryId: "t_/gallery-wide", sortOrder: 2, kind: "detail", width: 1600, height: 900 },
  ]);
});

test.afterAll(async () => {
  await t?.deleteProductsWhereSlugStarts(`qa-gallery-${run}`);
  await t?.cleanup();
});

test.afterAll(async ({ request }) => {
  await refreshCachedPages(request, ["/gallery", "/portraits", "/nature"]);
});

test("the gallery lists published paintings and hides drafts", async ({ page, request }) => {
  await refreshCachedPages(request, ["/gallery", "/portraits", "/nature"]);
  await page.goto("/gallery");
  await expect(page.getByRole("heading", { level: 1, name: "Gallery" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`Gallery live ${run}`) })).toBeVisible();
  await expect(page.getByText(`Gallery draft ${run}`)).toHaveCount(0);
});

test("category pages filter by category and unknown paths are 404", async ({ page }) => {
  await page.goto("/portraits");
  await expect(page.getByRole("heading", { level: 1, name: "Portraits" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`Gallery live ${run}`) })).toBeVisible();
  await page.goto("/nature");
  await expect(page.getByText(`Gallery live ${run}`)).toHaveCount(0);
  const response = await page.goto("/sculptures");
  expect(response?.status()).toBe(404);
});

test("an old query-string page address still shows the gallery", async ({ page }) => {
  const response = await page.goto("/gallery?cursor=%25%25%25");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Gallery" })).toBeVisible();
});

test("a tampered page cursor in the path is 404, so junk pages are never cached", async ({ page }) => {
  expect((await page.goto("/gallery/after/not-a-cursor"))?.status()).toBe(404);
  expect((await page.goto("/portraits/after/not-a-cursor"))?.status()).toBe(404);
  expect((await page.goto("/sculptures/after/not-a-cursor"))?.status()).toBe(404);
});

test("the painting page shows its photos in their shape, details, story and enquiry links", async ({ page }) => {
  await page.goto(`/art/${live}`);
  await expect(page.getByRole("heading", { level: 1, name: `Gallery live ${run}` })).toBeVisible();
  const main = page.getByRole("img").first();
  await expect(main).toHaveAttribute("width", "900");
  await expect(main).toHaveAttribute("height", "1400");
  await expect(page.locator("dl").getByText("16 × 20 in (40 × 50 cm)", { exact: true })).toBeVisible();
  await expect(page.locator("dl").getByText("Price on request")).toBeVisible();
  await expect(page.getByText("Painted on a windy morning.")).toBeVisible();
  const enquiry = page.getByRole("link", { name: "Ask about this painting" });
  await expect(enquiry).toHaveAttribute("href", new RegExp(`wa\\.me/\\d+\\?text=.*Gallery%20live%20${run}`));
  await expect(page.getByRole("link", { name: "Commission a similar painting" })).toHaveAttribute(
    "href",
    "/commission",
  );
});

test("drafts and unknown paintings are 404", async ({ page }) => {
  expect((await page.goto(`/art/${draft}`))?.status()).toBe(404);
  expect((await page.goto(`/art/no-such-painting-${run}`))?.status()).toBe(404);
});

test("reordering photos in the studio updates the painting page", async ({ page, context, baseURL }) => {
  await page.goto(`/art/${live}`);
  await expect(page.getByRole("img").first()).toHaveAttribute("width", "900");
  await signInAsAdmin(context, baseURL!);
  await page.goto(`/admin/paintings/${await t.productId(live)}`);
  const photos = page.getByRole("listitem").filter({ has: page.getByRole("img") });
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/admin/paintings/"));
  await photos.nth(0).getByRole("button", { name: "Move down" }).click();
  await saved;
  await expect(photos.nth(0)).toContainText("Landscape (horizontal)");
  await page.reload();
  await expect(photos.nth(0)).toContainText("Landscape (horizontal)");
  await page.goto(`/art/${live}`);
  await expect(page.getByRole("img").first()).toHaveAttribute("width", "1600");
});
