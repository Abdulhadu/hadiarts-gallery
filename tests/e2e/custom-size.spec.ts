import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { eq, inArray, like } from "drizzle-orm";
import { orders } from "@/db/schema";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl } from "./helpers/admin-session";
import { mockCommissionServices } from "./helpers/commission-mocks";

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

async function openCustom(page: Page, subject = "Abstract") {
  await mockCommissionServices(page);
  await page.goto("/commission");
  await option(page, subject).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await option(page, "Custom size").click();
  return page.getByTestId("custom-size");
}

async function expectedPrice(page: Page, standard: string) {
  const text = (await option(page, standard).textContent()) ?? "";
  const amount = text.match(/From (\$[\d,]+)/)?.[1];
  return amount ? `From ${amount}, priced as ${standard}` : "Hadi will confirm the price";
}

test("a custom size is typed, seen on the wall, picked from paper sizes and drawn", async ({ page }) => {
  const card = await openCustom(page);
  await card.getByLabel("Width").fill("17");
  await card.getByLabel("Height").fill("22");
  await expect(card.getByTestId("custom-price")).toContainText(await expectedPrice(page, "18 × 24 in"));

  await card.getByRole("button", { name: "cm" }).click();
  await expect(card.getByLabel("Width")).toHaveValue("43");
  await expect(card.getByLabel("Height")).toHaveValue("56");
  await card.getByRole("button", { name: "in", exact: true }).click();

  await card.getByRole("button", { name: "See it on your wall" }).click();
  const wall = page.getByRole("dialog", { name: "See it on your wall" });
  await expect(wall).toBeVisible();
  await expect(wall.getByTestId("wall-size")).toHaveText("17 × 22 in");
  await expect(wall.getByTestId("wall-dimensions")).toContainText("17 in");

  await wall.getByRole("button", { name: "Ready sizes" }).click();
  await wall.getByRole("button", { name: "A2", exact: true }).click();
  await expect(wall.getByTestId("wall-size")).toHaveText("16.5 × 23.4 in");

  await wall.getByRole("button", { name: "Draw", exact: true }).click();
  const scene = await wall.getByTestId("wall-scene").boundingBox();
  const start = { x: scene!.x + scene!.width * 0.3, y: scene!.y + scene!.height * 0.25 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 110, start.y + 80, { steps: 6 });
  await page.mouse.up();
  const drawn = (await wall.getByTestId("wall-size").textContent())!;
  expect(drawn).not.toBe("16.5 × 23.4 in");
  const [w, h] = drawn.replace(" in", "").split(" × ");

  await wall.getByRole("button", { name: "Done, use this size" }).click();
  await expect(wall).toBeHidden();
  await expect(card.getByLabel("Width")).toHaveValue(w!);
  await expect(card.getByLabel("Height")).toHaveValue(h!);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBe(0);
});

test("a custom size under 8 by 10 in is stopped before the next step", async ({ page }) => {
  const card = await openCustom(page);
  await card.getByLabel("Width").fill("7");
  await card.getByLabel("Height").fill("9");
  await expect(card.getByTestId("custom-price")).toHaveText("The smallest size is 8 × 10 in.");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(card.getByRole("alert")).toContainText("The smallest size is 8 × 10 in");
});

test("an order with a custom size keeps its inches", async ({ page, isMobile }) => {
  test.skip(isMobile, "one saved order is enough");
  const email = `qa-${run}-custom@example.com`;
  const card = await openCustom(page);
  await card.getByLabel("Width").fill("20");
  await card.getByLabel("Height").fill("28");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("textbox", { name: "Your name", exact: true }).fill("QA Buyer");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page.getByRole("combobox", { name: "Shipping country" }).selectOption("GB");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("20 × 28 in (custom)").first()).toBeVisible();
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("status")).toContainText("Your number is");
  const [order] = await t.db.select().from(orders).where(eq(orders.email, email));
  expect(order!.selections).toMatchObject({
    type: "abstract",
    sizeKey: "custom",
    customWidthIn: 20,
    customHeightIn: 28,
  });
});

test("the wall preview has no accessibility problems axe can find", async ({ page }) => {
  const card = await openCustom(page);
  await card.getByLabel("Width").fill("24");
  await card.getByLabel("Height").fill("30");
  await card.getByRole("button", { name: "See it on your wall" }).click();
  await expect(page.getByRole("dialog", { name: "See it on your wall" })).toBeVisible();
  const results = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("on a phone a finger draws the canvas without scrolling the page, and the page scrolls again after", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "touch drawing is a phone check");
  const card = await openCustom(page);
  await card.getByRole("button", { name: "See it on your wall" }).click();
  const wall = page.getByRole("dialog", { name: "See it on your wall" });
  await wall.getByRole("button", { name: "Draw", exact: true }).click();
  const box = (await wall.getByTestId("wall-scene").boundingBox())!;
  const from = { x: Math.round(box.x + box.width * 0.25), y: Math.round(box.y + box.height * 0.25) };
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
    });
  const before = await page.evaluate(() => window.scrollY);
  await touch("touchStart", from.x, from.y);
  for (let i = 1; i <= 8; i++) await touch("touchMove", from.x + i * 14, from.y + i * 10);
  await touch("touchEnd", from.x + 112, from.y + 80);
  await expect(wall.getByTestId("wall-size")).not.toHaveText("24 × 30 in");
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await wall.getByRole("button", { name: "Done, use this size" }).click();
  await expect(wall).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");
});

test("a leftover custom number does not block a standard size", async ({ page }) => {
  const card = await openCustom(page);
  await card.getByLabel("Width").fill("150");
  await card.getByLabel("Height").fill("0.5");
  await option(page, "16 × 20 in").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
});
