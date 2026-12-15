import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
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

const WALK_TIMEOUT = 60_000;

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
  test.setTimeout(120_000);
  await publishFromStudio(page, baseURL!);
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("room-name")).not.toBeEmpty();

  const list = page.getByRole("navigation", { name: "In this gallery" });
  await expect(list.getByRole("link", { name: portraitTitle })).toHaveAttribute("href", `/art/${portrait}`);

  const panel = page.getByRole("dialog");
  await tourTo(page, "Next painting", (title) => title === portraitTitle);
  await expect(panel.getByRole("heading")).toHaveText(portraitTitle);
  await expect(panel).toContainText("24 × 31 in (60 × 80 cm)");
  await expect(panel.getByRole("link", { name: "View painting" })).toHaveAttribute("href", `/art/${portrait}`);
  await expect(page.getByTestId("room-name")).toHaveText("Portraits", { timeout: WALK_TIMEOUT });

  await panel.getByRole("button", { name: "Close painting details" }).click();
  await expect(panel).toHaveCount(0);
});

test("the painting's photo shows on the wall without glare washing it out", async ({ page }) => {
  test.setTimeout(120_000);
  const photo = readFileSync("public/images/category-abstract.webp");
  await page.route("https://res.cloudinary.com/**", (route) =>
    route.fulfill({ body: photo, contentType: "image/webp", headers: { "access-control-allow-origin": "*" } }),
  );
  await page.goto("/virtual-gallery");
  await tourTo(page, "Next painting", (title) => title === portraitTitle);
  await page.getByRole("button", { name: "Close painting details" }).click();
  const canvas = page.getByTestId("gallery-canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas.locator("xpath=..")).toHaveAttribute("data-moving", "no", { timeout: 60_000 });
  const measure = async () => {
    const shot = (await canvas.screenshot()).toString("base64");
    const { red, glare } = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const box = g.getImageData(img.width * 0.47, img.height * 0.42, img.width * 0.06, img.height * 0.2).data;
      let reds = 0;
      let white = 0;
      for (let i = 0; i < box.length; i += 4) {
        if (box[i]! - box[i + 2]! > 60) reds++;
        if (box[i]! > 245 && box[i + 1]! > 240 && box[i + 2]! > 230) white++;
      }
      const n = box.length / 4;
      return { red: reds / n, glare: white / n };
    }, shot);
    return { red, glare };
  };
  await expect.poll(async () => (await measure()).red, { timeout: 30_000 }).toBeGreaterThan(0.1);
  const { glare } = await measure();
  expect(glare).toBeLessThan(0.01);
});

test("opening the 3D gallery and a painting in it is counted for analytics", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { hadiartsEvents: unknown[] }).hadiartsEvents = [];
  });
  await page.goto("/virtual-gallery");
  const events = () =>
    page.evaluate(
      () =>
        (window as unknown as { hadiartsEvents: { event: string; props: Record<string, unknown> }[] }).hadiartsEvents,
    );
  await expect.poll(async () => (await events()).map((e) => e.event)).toContain("virtual_gallery_opened");
  await page.getByRole("button", { name: "Next painting" }).click();
  await expect
    .poll(async () => (await events()).find((e) => e.event === "painting_opened_3d")?.props.source)
    .toBe("tour");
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
    await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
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

test("arrow keys walk in the gallery but are left to the page once it is out of view", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "keyboard test");
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-immersive]")).toHaveAttribute("data-immersive", "no");
  await page.evaluate(() => {
    const w = window as unknown as { lastArrowBlocked?: boolean };
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowDown") w.lastArrowBlocked = e.defaultPrevented;
    });
  });
  const blocked = () => page.evaluate(() => (window as unknown as { lastArrowBlocked?: boolean }).lastArrowBlocked);
  const view = page.getByTestId("gallery-canvas").locator("xpath=..");

  await page.evaluate(() => window.scrollTo(0, 150));
  await expect(view).toHaveAttribute("data-keys", "walk");
  await page.keyboard.press("ArrowDown");
  expect(await blocked()).toBe(true);

  const below = await page
    .getByTestId("gallery-canvas")
    .evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY + 20);
  await page.evaluate((y) => window.scrollTo(0, y), below);
  await expect(view).toHaveAttribute("data-keys", "page");
  await page.keyboard.press("ArrowDown");
  expect(await blocked()).toBe(false);
});

test("the map shows the rooms and tapping one walks you there through the doorways", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  const rooms = page.getByRole("navigation", { name: "Rooms" });
  const show = page.getByRole("button", { name: "Show map" });
  if (await show.isVisible()) await show.click();
  await expect(rooms.getByRole("button", { name: "Go to Portraits" })).toBeVisible();
  await expect(rooms.getByRole("button", { name: "Go to Nature" })).toBeVisible();
  await rooms.getByRole("button", { name: "Go to Nature" }).click();
  await expect(page.getByTestId("room-name")).toHaveText("Nature", { timeout: WALK_TIMEOUT });
  await expect(rooms.getByRole("button", { name: "Go to Nature" })).toHaveAttribute("aria-current", "location");
  await expect(page.getByTestId("map-you")).toHaveAttribute("style", /translate/);

  await page.getByRole("button", { name: "Hide map" }).click();
  await expect(rooms).toHaveCount(0);
  await page.getByRole("button", { name: "Show map" }).click();
  await expect(page.getByRole("navigation", { name: "Rooms" })).toBeVisible();
});

test("adding ?fps=1 shows a frame-rate counter for checking phones", async ({ page }) => {
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("fps")).toHaveCount(0);
  await page.goto("/virtual-gallery?fps=1");
  await expect(page.getByTestId("fps")).toHaveText(/^\d+ fps$/, { timeout: 10_000 });
});

test("on a 320px phone the map and the walking stick do not overlap", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phone layout");
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-map")).toBeVisible();
  await expect(page.getByTestId("touch-stick")).toBeVisible();
  const map = await page.getByTestId("gallery-map").boundingBox();
  const stick = await page.getByTestId("touch-stick").boundingBox();
  expect(map && stick).toBeTruthy();
  const apart = map!.y + map!.height <= stick!.y || map!.x >= stick!.x + stick!.width;
  expect(apart).toBe(true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the gallery opens in full view, shows how to walk, and Esc or Exit returns to the page", async ({
  page,
}, info) => {
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  const view = page.locator("[data-immersive]");
  await expect(view).toHaveAttribute("data-immersive", "yes");
  const box = await view.boundingBox();
  const size = page.viewportSize()!;
  expect(Math.round(box!.width)).toBe(size.width);
  expect(Math.round(box!.height)).toBe(size.height);
  const help = page.getByRole("region", { name: "How to walk" });
  await expect(help).toBeVisible();
  if (info.project.name === "mobile") await expect(help).toContainText("round stick");
  else await expect(help).toContainText("Esc");
  await help.getByRole("button", { name: "Start walking" }).click();
  await expect(help).toHaveCount(0);

  if (info.project.name === "mobile") await page.getByRole("button", { name: "Exit full view" }).click();
  else await page.keyboard.press("Escape");
  await expect(view).toHaveAttribute("data-immersive", "no");
  await expect(page.getByRole("heading", { level: 1, name: "Virtual gallery" })).toBeInViewport();
  await page.getByRole("button", { name: "Full view" }).click();
  await expect(view).toHaveAttribute("data-immersive", "yes");
});

test("on a phone the painting details sit above the painting, clear of the walking stick", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phone layout");
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-canvas").locator("canvas")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Next painting" }).click();
  const panel = await page.getByRole("dialog").boundingBox();
  const size = page.viewportSize()!;
  expect(panel!.y + panel!.height).toBeLessThan(size.height * 0.3);
  const stick = await page.getByTestId("touch-stick").boundingBox();
  expect(stick!.x + stick!.width / 2).toBeCloseTo(size.width / 2, -1);
});

test("the gallery loads without script errors on phones and computers", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/virtual-gallery");
  await expect(page.getByTestId("gallery-map")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
});
