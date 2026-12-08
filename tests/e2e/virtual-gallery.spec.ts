import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sql } from "drizzle-orm";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const prefix = `qa-3d-${run}`;
const portrait = `${prefix}-portrait`;
const landscape = `${prefix}-landscape`;
const portraitTitle = `QA 3D portrait ${run}`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
  await t.insertProductRow({ slug: portrait, title: portraitTitle, category: "portraits", status: "published" });
  await t.insertProductRow({
    slug: landscape,
    title: `QA 3D landscape ${run}`,
    category: "nature",
    status: "published",
  });
  await t.db.execute(
    sql`update products set attributes = attributes || '{"widthCm": 60, "heightCm": 80}'::jsonb where slug = ${portrait}`,
  );
  await t.db.execute(
    sql`update products set attributes = attributes - 'widthCm' - 'heightCm' where slug = ${landscape}`,
  );
  await t.insertMedia(portrait, [{ cloudinaryId: "t_/3d-tall", sortOrder: 1, kind: "main", width: 900, height: 1200 }]);
  await t.insertMedia(landscape, [
    { cloudinaryId: "t_/3d-wide", sortOrder: 1, kind: "main", width: 1600, height: 900 },
  ]);
});

test.afterAll(async () => {
  await t?.deleteProductsWhereSlugStarts(prefix);
  await t?.cleanup();
});

async function publishFromStudio(page: Page, baseURL: string) {
  await signInAsAdmin(page.context(), baseURL);
  await page.goto(`/admin/paintings/${await t.productId(portrait)}`);
  await page.getByRole("button", { name: "Save painting" }).click();
  await expect(page.getByRole("status")).toContainText("Saved");
}

async function tourTo(page: Page, button: string, matches: (title: string) => boolean) {
  const total = await page.getByRole("navigation", { name: "In this gallery" }).getByRole("link").count();
  const heading = page.getByRole("dialog").getByRole("heading");
  let previous = "";
  for (let i = 0; i < total; i++) {
    await page.getByRole("button", { name: button }).click();
    await expect(heading).not.toHaveText(previous);
    previous = (await heading.textContent()) ?? "";
    if (matches(previous)) return;
  }
}

test("a visitor tours the 3D gallery and opens a painting", async ({ page, baseURL }) => {
  await publishFromStudio(page, baseURL!);
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible();
  await expect(page.getByTestId("room-name")).not.toBeEmpty();

  const list = page.getByRole("navigation", { name: "In this gallery" });
  await expect(list.getByRole("link", { name: portraitTitle })).toHaveAttribute("href", `/art/${portrait}`);

  const panel = page.getByRole("dialog");
  await tourTo(page, "Next painting", (title) => title === portraitTitle);
  await expect(panel.getByRole("heading")).toHaveText(portraitTitle);
  await expect(panel).toContainText("24 × 31 in (60 × 80 cm)");
  await expect(panel.getByRole("link", { name: "View painting" })).toHaveAttribute("href", `/art/${portrait}`);
  await expect(page.getByTestId("room-name")).toHaveText("Portraits", { timeout: 10_000 });

  await panel.getByRole("button", { name: "Close painting details" }).click();
  await expect(panel).toHaveCount(0);
});

test("a painting without a size says it is shown at an approximate size", async ({ page }) => {
  await page.goto("/virtual-gallery");
  await tourTo(page, "Previous painting", (title) => title === `QA 3D landscape ${run}`);
  await expect(page.getByRole("dialog")).toContainText("Shown at an approximate size.");
});

test("3D code loads only on the virtual gallery page", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => "__THREE__" in window)).toBe(false);
  await page.goto("/virtual-gallery");
  await expect.poll(() => page.evaluate(() => "__THREE__" in window)).toBe(true);
});

test("without WebGL the visitor is sent to the 2D gallery", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type.startsWith("webgl")) return null;
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto("/virtual-gallery");
  await expect(page.getByRole("status")).toContainText("Your browser cannot show the 3D gallery.");
  await expect(page.getByRole("link", { name: "Browse the paintings in the gallery instead" })).toHaveAttribute(
    "href",
    "/gallery",
  );
});

for (const width of [320, 390]) {
  test(`the virtual gallery fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/virtual-gallery");
    await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("phones get a walking stick, desktops do not", async ({ page }, info) => {
  await page.goto("/virtual-gallery");
  const stick = page.getByTestId("touch-stick");
  if (info.project.name === "mobile") await expect(stick).toBeVisible();
  else await expect(stick).toBeHidden();
});

test("arrow keys walk in the gallery but scroll the page once it is out of view", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "keyboard test");
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 150));
  await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => window.scrollY)).toBe(150);
  await page.getByRole("navigation", { name: "In this gallery" }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, window.scrollY - 200));
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
});
