import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const slug = `qa-home-${run}`;
const title = `QA home ${run}`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
  await t.insertProductRow({ slug, title, category: "portraits", status: "published", isFeatured: true });
  await t.insertMedia(slug, [{ cloudinaryId: "t_/home-tall", sortOrder: 1, kind: "main", width: 900, height: 1400 }]);
});

test.afterAll(async () => {
  await t?.deleteProductsWhereSlugStarts(slug);
  await t?.cleanup();
});

test("a featured painting saved in the studio appears on the home page in its own shape", async ({
  page,
  context,
  baseURL,
}) => {
  await signInAsAdmin(context, baseURL!);
  await page.goto(`/admin/paintings/${await t.productId(slug)}`);
  await page.getByRole("button", { name: "Save painting" }).click();
  await expect(page.getByRole("status")).toContainText("Saved");

  await page.goto("/");
  const card = page.getByRole("link", { name: new RegExp(title) });
  await expect(card).toBeVisible();
  const image = card.getByRole("img");
  await expect(image).toHaveAttribute("width", "900");
  await expect(image).toHaveAttribute("height", "1400");
});

test("the home wall offers more paintings and a way into the full gallery", async ({ page }) => {
  await page.goto("/");
  const wall = page.locator("section[aria-labelledby='featured-title']");
  await expect(wall.getByRole("link", { name: /View the full gallery/ })).toHaveAttribute("href", "/gallery");
  const more = wall.getByRole("button", { name: /^Show \d+ more$/ });
  if (await more.count()) {
    await more.click();
    await expect(more).toHaveCount(0);
  }
});
