import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { like } from "drizzle-orm";
import { shippingZones } from "@/db/schema";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";
import { mockCommissionServices } from "./helpers/commission-mocks";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 6);
const zoneName = `QA ${run} Islands`;
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
});

test.afterAll(async () => {
  await t.db.delete(shippingZones).where(like(shippingZones.name, `QA ${run}%`));
  await t?.cleanup();
});

function estimate(page: Page) {
  return page.getByTestId("shipping-estimate");
}

test("Hadi enters DHL rates; the pricing calculator and the order form show the range", async ({
  page,
  context,
  baseURL,
  isMobile,
}) => {
  test.skip(isMobile, "changes shared shipping zones; desktop only");
  await signInAsAdmin(context, baseURL!);
  await page.goto("/admin/shipping");
  const newZone = page.getByRole("form", { name: "New zone" });
  await newZone.getByLabel("Zone name").fill(zoneName);
  await newZone.getByLabel("Country codes").fill("is, nz, ZZ");
  await newZone.getByRole("button", { name: "Add zone" }).click();
  await expect(newZone.getByRole("status")).toContainText("Unknown country codes: ZZ");
  await newZone.getByLabel("Country codes").fill("is, nz");
  await newZone.getByRole("button", { name: "Add zone" }).click();
  const zone = page.getByRole("region", { name: zoneName });
  await expect(zone).toContainText("Iceland, New Zealand");

  const again = page.getByRole("form", { name: "New zone" });
  await again.getByLabel("Zone name").fill(`QA ${run} Clash`);
  await again.getByLabel("Country codes").fill("IS");
  await again.getByRole("button", { name: "Add zone" }).click();
  await expect(again.getByRole("status")).toHaveText(`Iceland is already in ${zoneName}.`);

  const rate = zone.getByRole("form", { name: `Add a rate to ${zoneName}` });
  await rate.getByLabel("Up to (cm)").fill("80");
  await rate.getByLabel("From $").fill("70");
  await rate.getByLabel("To $").fill("60");
  await rate.getByRole("button", { name: "Add rate" }).click();
  await expect(rate.getByRole("status")).toHaveText("The lowest price must not be above the highest");
  await rate.getByLabel("From $").fill("45");
  await rate.getByRole("button", { name: "Add rate" }).click();
  await expect(zone).toContainText("Rolled in a tube, up to 80 cm");
  await rate.getByLabel("Package").selectOption("crate");
  await rate.getByLabel("Up to (cm)").fill("120");
  await rate.getByLabel("From $").fill("120");
  await rate.getByLabel("To $").fill("150");
  await rate.getByRole("button", { name: "Add rate" }).click();
  await expect(zone).toContainText("Stretched, in a wooden crate, up to 120 cm");

  await page.goto("/pricing");
  const calculator = page.getByTestId("shipping-calculator");
  await calculator.getByLabel("Ship to").selectOption("IS");
  await calculator.getByLabel("Painting size").selectOption("16x20");
  await expect(estimate(page)).toContainText("Rolled in a tube: $45 to $60");
  await expect(estimate(page)).toContainText("Stretched, in a wooden crate: $120 to $150");
  await calculator.getByLabel("Painting size").selectOption("30x40");
  await expect(estimate(page)).not.toContainText("tube");
  await expect(estimate(page)).toContainText("crate: $120 to $150");
  await calculator.getByLabel("Ship to").selectOption("PK");
  await expect(estimate(page)).toHaveText(/Hadi will quote shipping to Pakistan/);

  await mockCommissionServices(page);
  await page.goto("/commission");
  await page
    .locator("form label")
    .filter({ has: page.getByText("Abstract", { exact: true }) })
    .click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page
    .locator("form label")
    .filter({ has: page.getByText("16 × 20 in", { exact: true }) })
    .click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("combobox", { name: "Shipping country" }).selectOption("NZ");
  await expect(page.getByTestId("details-shipping")).toContainText("DHL Express to New Zealand");
  await expect(page.getByTestId("details-shipping")).toContainText("Rolled in a tube: $45 to $60");

  await page.goto("/admin/shipping");
  await page
    .getByRole("region", { name: zoneName })
    .getByRole("button", { name: `Delete zone ${zoneName}` })
    .click();
  await expect(page.getByRole("region", { name: zoneName })).toHaveCount(0);
});

test("the pricing page lists every size with 1 to 3 people or pets and the extras", async ({ page, isMobile }) => {
  await page.goto("/pricing");
  const prices = isMobile ? page.getByTestId("price-cards") : page.getByTestId("price-table");
  await expect(prices).toBeVisible();
  for (const size of ["12 × 16 in", "16 × 20 in", "18 × 24 in", "24 × 36 in", "30 × 40 in"]) {
    await expect(prices).toContainText(size);
  }
  await expect(prices).not.toContainText("$0");
  await expect(page.getByRole("link", { name: "Commission a painting" }).last()).toBeVisible();
});

for (const width of [320, 390]) {
  test(`the pricing page fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/pricing");
    await page.getByTestId("shipping-calculator").getByLabel("Ship to").selectOption("US");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
    await expect(page.getByTestId("price-cards")).toBeVisible();
  });
}
