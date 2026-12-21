import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sql } from "drizzle-orm";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl } from "./helpers/admin-session";
import { refreshCachedPages } from "./helpers/refresh-page";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const prefix = `qa-extras-${run}`;
const pair = `${prefix}-pair`;
const other = `${prefix}-other`;
const bare = `${prefix}-bare`;
const sizeless = `${prefix}-sizeless`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
  await t.insertProductRow({ slug: pair, title: `Extras pair ${run}`, category: "portraits", status: "published" });
  await t.insertProductRow({ slug: other, title: `Extras other ${run}`, category: "abstract", status: "published" });
  await t.insertProductRow({ slug: bare, title: `Extras bare ${run}`, category: "portraits", status: "published" });
  await t.insertProductRow({
    slug: sizeless,
    title: `Extras sizeless ${run}`,
    category: "nature",
    status: "published",
  });
  await t.db.execute(sql`update products set sort_order = -1000 where slug like ${`${prefix}%`}`);
  await t.db.execute(sql`update products set attributes = '{"medium":"Oil"}'::jsonb where slug = ${sizeless}`);
  await t.insertMedia(pair, [
    { cloudinaryId: "t_/extras-client", sortOrder: 1, kind: "reference", width: 1000, height: 1250 },
    { cloudinaryId: "t_/extras-painting", sortOrder: 2, kind: "main", width: 800, height: 1000 },
    { cloudinaryId: "t_/extras-detail", sortOrder: 3, kind: "detail", width: 1600, height: 900 },
  ]);
  await t.insertMedia(other, [{ cloudinaryId: "t_/extras-other", sortOrder: 1, kind: "main" }]);
  await t.insertMedia(bare, [{ cloudinaryId: "t_/extras-bare-client", sortOrder: 1, kind: "reference" }]);
  await t.insertMedia(sizeless, [{ cloudinaryId: "t_/extras-sizeless", sortOrder: 1, kind: "main" }]);
});

test.afterAll(async () => {
  await t?.deleteProductsWhereSlugStarts(prefix);
  await t?.cleanup();
});

test.afterAll(async ({ request }) => {
  await refreshCachedPages(request, ["/portraits", "/abstract"]);
});

test("the main photo opens full screen with zoom, next and Escape; the client photo is not in it", async ({ page }) => {
  await page.goto(`/art/${pair}`);
  const opener = page.getByRole("button", { name: /Open full screen/ }).first();
  await expect(opener.getByRole("img")).toHaveAttribute("src", /extras-painting/);
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("1 of 2")).toBeVisible();
  await expect(dialog.getByTestId("viewer-image")).toHaveAttribute("src", /extras-painting/);
  await dialog.getByRole("button", { name: "Zoom in" }).click();
  await expect(dialog.getByTestId("zoom-level")).toHaveText("150%");
  await dialog.getByTestId("viewer-image").dblclick();
  await expect(dialog.getByTestId("zoom-level")).toHaveText("100%");
  await expect(dialog.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByText("2 of 2")).toBeVisible();
  await expect(dialog.getByTestId("viewer-image")).toHaveAttribute("src", /extras-detail/);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByText("1 of 2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("keyboard focus stays on the zoom button while zooming", async ({ page }) => {
  await page.goto(`/art/${pair}`);
  await page
    .getByRole("button", { name: /Open full screen/ })
    .first()
    .click();
  const zoomIn = page.getByRole("dialog").getByRole("button", { name: "Zoom in" });
  await zoomIn.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("zoom-level")).toHaveText("150%");
  await expect(zoomIn).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("zoom-level")).toHaveText("200%");
});

test("on a phone the viewer fills the screen and its buttons stay reachable", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto(`/art/${pair}`);
  await page
    .getByRole("button", { name: /Open full screen/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  const viewport = page.viewportSize()!;
  const box = (await dialog.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
  for (const name of ["Close photo", "Zoom in", "Next →", "← Previous"]) {
    await expect(dialog.getByRole("button", { name })).toBeInViewport();
  }
  await dialog.getByRole("button", { name: "Close photo" }).click();
  await expect(dialog).toBeHidden();
});

test("the before-and-after slider moves with the keyboard", async ({ page }) => {
  await page.goto(`/art/${pair}`);
  const section = page.getByRole("region", { name: "From photo to painting" });
  const slider = section.getByRole("slider");
  const layer = section.getByTestId("before-layer");
  await expect(layer).toHaveAttribute("style", /inset\(0(px)? 50% 0(px)? 0(px)?\)/);
  await slider.focus();
  await page.keyboard.press("End");
  await expect(layer).toHaveAttribute("style", /inset\(0(px)? 0% 0(px)? 0(px)?\)/);
  await page.keyboard.press("Home");
  await expect(layer).toHaveAttribute("style", /inset\(0(px)? 100% 0(px)? 0(px)?\)/);
});

test("the room preview hangs the painting at its true width on a 3 m wall", async ({ page }) => {
  await page.goto(`/art/${pair}`);
  const room = (await page.getByTestId("room-preview").boundingBox())!;
  const painting = (await page.getByTestId("room-painting").boundingBox())!;
  expect(painting.width / room.width).toBeCloseTo(40 / 300, 2);
  expect(painting.y).toBeGreaterThanOrEqual(room.y);
  expect(painting.y + painting.height).toBeLessThanOrEqual(room.y + room.height);
  await expect(page.getByText("Shown to scale on a 3 m wide wall above a 2 m sofa.")).toBeVisible();
});

test("related paintings list others with photos, never itself or photo-less ones", async ({ page }) => {
  await page.goto(`/art/${pair}`);
  const related = page.getByRole("region", { name: "More paintings you may like" });
  const links = related.getByRole("link");
  expect(await links.count()).toBeLessThanOrEqual(4);
  expect(await links.count()).toBeGreaterThanOrEqual(1);
  await expect(related.getByRole("link", { name: new RegExp(`Extras pair ${run}`) })).toHaveCount(0);
  await expect(related.getByRole("link", { name: new RegExp(`Extras bare ${run}`) })).toHaveCount(0);
});

test("a painting with only a client photo shows no broken photo, slider or room", async ({ page }) => {
  await page.goto(`/art/${bare}`);
  await expect(page.getByText("Photo coming soon")).toBeVisible();
  await expect(page.getByRole("region", { name: "From photo to painting" })).toHaveCount(0);
  await expect(page.getByTestId("room-preview")).toHaveCount(0);
  await expect(page.getByRole("img", { name: /bare/ })).toHaveCount(0);
});

test("a painting without a size has no room preview but still opens full screen", async ({ page }) => {
  await page.goto(`/art/${sizeless}`);
  await expect(page.getByTestId("room-preview")).toHaveCount(0);
  await page
    .getByRole("button", { name: /Open full screen/ })
    .first()
    .click();
  await expect(page.getByRole("dialog").getByText("1 of 1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next →" })).toHaveCount(0);
});

test("the portraits page shows before-and-after pairs", async ({ page, request }) => {
  await refreshCachedPages(request, ["/portraits", "/abstract"]);
  await page.goto("/portraits");
  const section = page.getByRole("region", { name: "From photo to painting" });
  await expect(section.getByRole("link", { name: `Extras pair ${run}` })).toBeVisible();
  await expect(section.getByRole("link", { name: `Extras bare ${run}` })).toHaveCount(0);
  await page.goto("/abstract");
  await expect(page.getByRole("region", { name: "From photo to painting" })).toHaveCount(0);
});

for (const width of [320, 390, 768, 1280]) {
  test(`the painting page has no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/art/${pair}`);
    await page.getByTestId("room-preview").scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
  });
}
