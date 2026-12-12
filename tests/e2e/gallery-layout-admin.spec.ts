import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { desc, gt } from "drizzle-orm";
import { galleryLayouts } from "@/db/schema";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
const prefix = `qa-order-${run}`;
let t: TestDb;
let before = 0;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
  const [top] = await t.db
    .select({ v: galleryLayouts.version })
    .from(galleryLayouts)
    .orderBy(desc(galleryLayouts.version))
    .limit(1);
  before = top?.v ?? 0;
  for (const n of [1, 2, 3]) {
    await t.insertProductRow({
      slug: `${prefix}-${n}`,
      title: `Order ${run} ${n}`,
      category: "nature",
      status: "published",
    });
    await t.insertMedia(`${prefix}-${n}`, [
      { cloudinaryId: `t_/o${n}`, sortOrder: 1, kind: "main", width: 800, height: 600 },
    ]);
  }
});

test.afterAll(async () => {
  await t?.db.delete(galleryLayouts).where(gt(galleryLayouts.version, before));
  await t?.deleteProductsWhereSlugStarts(prefix);
  await t?.cleanup();
});

test("Hadi reorders a room and picks the featured wall, and the 3D gallery follows", async ({
  page,
  baseURL,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "one gallery layout is shared, so the desktop and phone runs would overwrite each other",
  );
  await signInAsAdmin(page.context(), baseURL!);
  await page.goto("/admin");
  await page.getByRole("navigation", { name: "Studio" }).getByRole("link", { name: "3D gallery" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "3D gallery order" })).toBeVisible();

  const nature = page.getByRole("region", { name: "Nature" });
  const mine = async () =>
    (
      await nature
        .getByRole("listitem")
        .filter({ hasText: `Order ${run}` })
        .allInnerTexts()
    ).map((s) => s.match(/Order \S+ \d/)![0]);
  await expect.poll(async () => (await mine()).length).toBe(3);
  const [first, second, last] = (await mine()) as [string, string, string];

  await nature.getByRole("button", { name: `Move ${last} up` }).click();
  await nature.getByRole("button", { name: `Move ${last} up` }).click();
  await nature.getByRole("button", { name: `Add ${second} to the featured wall` }).click();
  await expect(page.getByRole("region", { name: "Featured wall" })).toContainText(second);

  await page.getByRole("button", { name: "Save gallery order" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved. The 3D gallery now shows this order.");

  await page.reload();
  await expect.poll(mine).toEqual([last, first, second]);
  await expect(
    page
      .getByRole("region", { name: "Nature" })
      .getByRole("button", { name: `Remove ${second} from the featured wall` }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.goto("/virtual-gallery");
  const list = page.getByRole("navigation", { name: "In this gallery" });
  const natureLinks = await list
    .getByRole("heading", { name: "Nature" })
    .locator("xpath=..")
    .getByRole("link", { name: new RegExp(`Order ${run}`) })
    .allInnerTexts();
  expect(natureLinks).toEqual([last, first]);
  await expect(
    list.getByRole("heading", { name: "Featured" }).locator("xpath=..").getByRole("link", { name: second }),
  ).toBeVisible();
});

test("the gallery order screen fits a phone", async ({ page, baseURL }) => {
  await signInAsAdmin(page.context(), baseURL!);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/admin/gallery");
  await expect(page.getByRole("button", { name: "Save gallery order" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const title = page
    .getByRole("region", { name: "Nature" })
    .getByText(/^Order \S+ \d$/)
    .first();
  expect((await title.boundingBox())!.width).toBeGreaterThan(100);
});
