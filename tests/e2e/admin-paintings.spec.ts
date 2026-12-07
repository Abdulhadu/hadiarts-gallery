import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const title = `QA painting ${run}`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
});

test.afterAll(async () => {
  await t?.deleteProductsWhereSlugStarts(`qa-painting-${run}`);
  await t?.cleanup();
});

test.beforeEach(async ({ context, baseURL }) => {
  await signInAsAdmin(context, baseURL!);
});

test("creates a draft painting and lists it", async ({ page }) => {
  await page.goto("/admin/paintings/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Category").selectOption({ label: "Abstract" });
  await page.getByLabel("Medium").fill("Oil on canvas");
  await page.getByLabel("Width (cm)").fill("61");
  await page.getByLabel("Height (cm)").fill("76");
  await page.getByLabel("Year").fill("2025");
  await page.getByLabel("Price (USD)").fill("1,200");
  await page.getByRole("button", { name: "Create painting" }).click();

  await expect(page).toHaveURL(/\/admin\/paintings\/[0-9a-f-]{36}\?saved=1/);
  await expect(page.getByRole("status")).toContainText("Saved");
  await expect(page.getByLabel("Price (USD)")).toHaveValue("1200.00");

  await page.goto("/admin/paintings");
  const row = page.getByRole("row", { name: new RegExp(title) });
  await expect(row).toContainText("Draft");
  await expect(row).toContainText("$1,200");
  await expect(row).toContainText("No photos yet");
});

test("publishes the painting from its edit page", async ({ page }) => {
  await page.goto("/admin/paintings");
  await page.getByRole("link", { name: title }).click();
  await page.getByLabel("Status").selectOption("published");
  await page.getByRole("button", { name: "Save painting" }).click();
  await expect(page.getByRole("status")).toContainText("Saved");
  await page.goto("/admin/paintings");
  await expect(page.getByRole("row", { name: new RegExp(title) })).toContainText("Published");
});

test("shows field errors and keeps what was typed", async ({ page }) => {
  await page.goto("/admin/paintings/new");
  await page.getByLabel("Title").fill("x");
  await page.getByLabel("Medium").fill("Oil on canvas");
  await page.getByLabel("Price (USD)").fill("-5");
  await page.getByRole("button", { name: "Create painting" }).click();
  await expect(page.getByText("Enter a title of 2 to 160 characters")).toBeVisible();
  await expect(page.getByText("Choose a category")).toBeVisible();
  await expect(page.getByText("Enter a price like 450 or 450.50")).toBeVisible();
  await expect(page.getByLabel("Medium")).toHaveValue("Oil on canvas");
});

test("shows photos in their real shape with their orientation", async ({ page }) => {
  const slug = `qa-painting-${run}-photos`;
  await t.insertProductRow({ slug, title: `${title} photos`, category: "nature", status: "draft" });
  await t.insertMedia(slug, [
    { cloudinaryId: "t_/wide", sortOrder: 2, kind: "detail", width: 1600, height: 900 },
    { cloudinaryId: "t_/tall", sortOrder: 1, kind: "main", width: 900, height: 1400 },
    { cloudinaryId: "t_/even", sortOrder: 3, kind: "detail", width: 1000, height: 1000 },
  ]);
  const id = await t.productId(slug);

  await page.goto(`/admin/paintings/${id}`);
  const photos = page.getByRole("listitem").filter({ has: page.getByRole("img") });
  await expect(photos).toHaveCount(3);
  await expect(photos.nth(0)).toContainText("Main photo");
  await expect(photos.nth(0)).toContainText("Portrait (vertical)");
  await expect(photos.nth(1)).toContainText("Landscape (horizontal)");
  await expect(photos.nth(2)).toContainText("Square");

  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/admin/paintings/"));
  await photos.nth(0).getByRole("button", { name: "Move down" }).click();
  await saved;
  await expect(photos.nth(0)).toContainText("Landscape (horizontal)");
  await page.reload();
  await expect(photos.nth(0)).toContainText("Main photo");
  await expect(photos.nth(0)).toContainText("Landscape (horizontal)");

  page.once("dialog", (dialog) => dialog.accept());
  await photos.nth(2).getByRole("button", { name: "Remove" }).click();
  await expect(photos).toHaveCount(2);
});

test("the photo picker reacts to a chosen file and the page has no security-policy errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/i.test(message.text())) problems.push(message.text());
  });
  const slug = `qa-painting-${run}-picker`;
  await t.insertProductRow({ slug, title: `${title} picker`, category: "abstract", status: "draft" });
  await page.goto(`/admin/paintings/${await t.productId(slug)}`);
  await page.locator('input[type="file"]').setInputFiles({
    name: "small-photo.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(150 * 1024, 1),
  });
  await expect(page.getByText(/^small-photo\.jpg: /)).toBeVisible({ timeout: 15_000 });
  expect(problems).toEqual([]);
});
