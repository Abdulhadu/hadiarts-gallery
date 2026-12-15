import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { eq, inArray, like, sql } from "drizzle-orm";
import { orderPhotos, orders, orderStatusHistory } from "@/db/schema";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";
import { mockCommissionServices, PNG } from "./helpers/commission-mocks";

test.describe.configure({ mode: "serial" });
test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

const run = randomUUID().slice(0, 8);
let t: TestDb;

test.beforeAll(async () => {
  t = await createTestDb(e2eDatabaseUrl!);
});

test.afterAll(async () => {
  const mine = await t.db
    .select({ id: orders.id })
    .from(orders)
    .where(like(orders.email, `qa-${run}-%`));
  if (mine.length)
    await t.db.delete(orders).where(
      inArray(
        orders.id,
        mine.map((o) => o.id),
      ),
    );
  await t?.cleanup();
});

function option(page: Page, title: string) {
  return page.locator("form label").filter({ has: page.getByText(title, { exact: true }) });
}

async function chooseSubjectAndSize(page: Page, subject: string, size: string) {
  await option(page, subject).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await option(page, size).click();
}

async function addPhotos(page: Page, count: number) {
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  const files = Array.from({ length: count }, (_, i) => ({
    name: `photo-${i + 1}.png`,
    mimeType: "image/png",
    buffer: PNG,
  }));
  await page.getByTestId("photo-input").setInputFiles(files);
  await expect(page.getByText("Uploaded", { exact: true })).toHaveCount(count);
}

async function fillDetails(page: Page, email: string) {
  await page.getByRole("textbox", { name: "Your name", exact: true }).fill("QA Buyer");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page.getByRole("textbox", { name: /^WhatsApp/ }).fill("+44 7700 900123");
  await page.getByRole("combobox", { name: "Shipping country" }).selectOption("GB");
}

test("a buyer sends a pet portrait with photos; it is saved with its photos and first status", async ({ page }) => {
  const { uploads } = await mockCommissionServices(page);
  const email = `qa-${run}-pet@example.com`;
  await page.addInitScript(() => {
    (window as unknown as { hadiartsEvents: unknown[] }).hadiartsEvents = [];
  });
  await page.goto("/commission");
  await chooseSubjectAndSize(page, "Pet portrait", "12 × 16 in");
  await page.getByRole("button", { name: "One more" }).click();
  await expect(page.getByTestId("figures")).toHaveText("2");
  await option(page, "Background change").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await addPhotos(page, 2);
  expect(uploads.every((u) => u.startsWith("authenticated:hadiarts/orders/"))).toBe(true);
  await page.getByRole("textbox", { name: /Notes for Hadi/ }).fill("Max and Bella, both golden");
  await page.getByRole("button", { name: "Continue" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByTestId("price-summary")).toContainText("Hadi will confirm the price");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("status")).toContainText(/Your number is HA-\d{4}-\d{4,}/);
  const events = await page.evaluate(() => (window as unknown as { hadiartsEvents: unknown[] }).hadiartsEvents);
  expect(events).toEqual([
    { event: "commission_started", props: { category: "pet" } },
    { event: "commission_sent", props: { category: "pet", size: "12x16" } },
  ]);
  expect(JSON.stringify(events)).not.toContain(email);

  const [order] = await t.db.select().from(orders).where(eq(orders.email, email));
  expect(order).toMatchObject({
    status: "new",
    country: "GB",
    whatsapp: "447700900123",
    notes: "Max and Bella, both golden",
  });
  expect(order!.selections).toMatchObject({ type: "pet", sizeKey: "12x16", figures: 2, background: true, rush: false });
  expect(await t.db.select().from(orderPhotos).where(eq(orderPhotos.orderId, order!.id))).toHaveLength(2);
  expect(await t.db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, order!.id))).toHaveLength(1);
});

test("each step explains what is missing, and Back keeps the answers", async ({ page }) => {
  await mockCommissionServices(page);
  await page.goto("/commission");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Choose what you would like painted")).toBeVisible();
  await chooseSubjectAndSize(page, "Memorial portrait", "16 × 20 in");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Add at least one photo")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { name: /16 × 20 in/ })).toBeChecked();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { name: /Memorial portrait/ })).toBeChecked();
});

test("abstract needs no photo; a wrong email is caught before sending", async ({ page }) => {
  await mockCommissionServices(page);
  await page.goto("/commission");
  await chooseSubjectAndSize(page, "Abstract", "24 × 36 in");
  await expect(page.getByTestId("figures")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await fillDetails(page, "not-an-email");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Enter a valid email")).toBeVisible();
});

test("pressing Send twice saves one order", async ({ page }) => {
  await mockCommissionServices(page);
  const email = `qa-${run}-double@example.com`;
  await page.goto("/commission");
  await chooseSubjectAndSize(page, "Landscape", "18 × 24 in");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue" }).click();
  const send = page.getByRole("button", { name: "Send request" });
  await send.dblclick();
  await expect(page.getByRole("status")).toContainText("Your number is");
  expect(await t.db.select().from(orders).where(eq(orders.email, email))).toHaveLength(1);
});

test("prices set in the studio show on the form and in the summary", async ({ page, context, baseURL, isMobile }) => {
  test.skip(isMobile, "changes shared prices; desktop only");
  await signInAsAdmin(context, baseURL!);
  await page.goto("/admin/prices");
  const row = page.getByRole("form", { name: "Prices for 30 × 40 in" });
  await row.getByLabel("Base price (USD)").fill("900");
  await row.getByLabel("Each extra figure").fill("150");
  await row.getByLabel("Rush").fill("100");
  await row.getByRole("button", { name: "Save" }).click();
  await expect(row.getByRole("status")).toHaveText("Saved");
  try {
    await mockCommissionServices(page);
    await page.goto("/commission");
    await option(page, "Family portrait").click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("radio", { name: /30 × 40 in/ })).toBeVisible();
    await expect(page.getByText("From $900")).toBeVisible();
    await option(page, "30 × 40 in").click();
    await page.getByRole("button", { name: "One more" }).click();
    await option(page, "Rush").click();
    await page.getByRole("button", { name: "Continue" }).click();
    await addPhotos(page, 1);
    await page.getByRole("button", { name: "Continue" }).click();
    await fillDetails(page, `qa-${run}-priced@example.com`);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByTestId("price-summary")).toContainText("$1,150");
  } finally {
    await page.goto("/admin/prices");
    for (const label of ["Base price (USD)", "Each extra figure", "Rush"]) await row.getByLabel(label).fill("");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("status")).toHaveText("Saved");
    await t.db.execute(
      sql`update commission_options set base_price_cents = null, extra_figure_cents = 0, rush_cents = 0 where size_key = '30x40'`,
    );
  }
});

for (const width of [320, 390]) {
  test(`the form fits a ${width}px phone without sideways scrolling`, async ({ page }) => {
    await mockCommissionServices(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/commission");
    await chooseSubjectAndSize(page, "Couple portrait", "16 × 20 in");
    for (const step of [2, 3]) {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `step ${step}`).toBe(0);
      await page.getByRole("button", { name: "Continue" }).click();
    }
    await expect(page.getByRole("button", { name: "Choose photos" })).toBeInViewport({ ratio: 0.5 });
  });
}

async function tabTo(page: Page, target: Locator, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Could not reach the control with the Tab key");
}

async function arrowUntilChecked(page: Page, target: Locator) {
  for (let i = 0; i < 15 && !(await target.isChecked()); i++) await page.keyboard.press("ArrowDown");
  await expect(target).toBeChecked();
}

async function expectFocusRing(target: Locator) {
  await expect
    .poll(() =>
      target.evaluate((el) => {
        const style = getComputedStyle(el);
        return el.matches(":focus-visible") && style.outlineStyle !== "none" && style.outlineWidth !== "0px";
      }),
    )
    .toBe(true);
}

test("the whole order can be sent with the keyboard alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard test");
  await mockCommissionServices(page);
  await page.goto("/commission");
  const cont = page.getByRole("button", { name: "Continue" });
  const nextStep = async (title: string) => {
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-step-heading]", { hasText: title })).toBeFocused();
  };

  await tabTo(page, page.getByRole("radio").first());
  await arrowUntilChecked(page, page.getByRole("radio", { name: /^Abstract/ }));
  await tabTo(page, cont);
  await expectFocusRing(cont);
  await nextStep("Size and extras");

  await expect(page.getByRole("radio", { name: /24 × 36 in/ })).toBeVisible();
  await tabTo(page, page.getByRole("radio").first());
  await arrowUntilChecked(page, page.getByRole("radio", { name: /24 × 36 in/ }));
  await tabTo(page, cont);
  await nextStep("Photos and notes");

  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await tabTo(page, cont);
  await nextStep("Your details");

  const name = page.getByRole("textbox", { name: "Your name", exact: true });
  await tabTo(page, name);
  await expectFocusRing(name);
  await page.keyboard.type("Keyboard Buyer");
  await tabTo(page, page.getByRole("textbox", { name: "Email", exact: true }));
  await page.keyboard.type(`qa-${run}-kbd@example.com`);
  await tabTo(page, page.getByRole("combobox", { name: "Shipping country" }));
  await page.keyboard.type("United Kingdom");
  await expect(page.getByRole("combobox", { name: "Shipping country" })).toHaveValue("GB");
  await tabTo(page, cont);
  await nextStep("Check and send");

  const send = page.getByRole("button", { name: "Send request" });
  await tabTo(page, send);
  await expectFocusRing(send);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText(/Your number is HA-\d{4}-\d{4,}/);
});

test("the step buttons are big enough to tap on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone check");
  await mockCommissionServices(page);
  await page.goto("/commission");
  await chooseSubjectAndSize(page, "Abstract", "16 × 20 in");
  const box = await page.getByRole("button", { name: "Step 1: Subject" }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(24);
});
