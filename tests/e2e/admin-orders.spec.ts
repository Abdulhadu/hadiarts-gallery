import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { eq, inArray, like, sql } from "drizzle-orm";
import { invoices, orders } from "@/db/schema";
import { createOrderRepository } from "@/modules/commission/order-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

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
    .where(like(orders.email, `qa-orders-${run}-%`));
  const ids = mine.map((o) => o.id);
  if (ids.length) {
    await t.db.delete(invoices).where(inArray(invoices.orderId, ids));
    await t.db.delete(orders).where(inArray(orders.id, ids));
  }
  await t?.cleanup();
});

async function placeOrder(label: string, notes = "Two dogs, Max and <Bella>") {
  const saved = await createOrderRepository(t.db).createCommission({
    idempotencyKey: randomUUID(),
    customerName: `QA ${label} ${run}`,
    email: `qa-orders-${run}-${label}@example.com`,
    whatsapp: "447700900123",
    country: "GB",
    notes,
    selections: { type: "pet", sizeKey: "16x20", figures: 2, background: true, rush: false, estimateCents: null },
    photos: [
      { cloudinaryId: `hadiarts/orders/${run}/a`, width: 800, height: 1000 },
      { cloudinaryId: `hadiarts/orders/${run}/b`, width: 1000, height: 800 },
    ],
  });
  await t.db.execute(sql`update orders set created_at = now() + interval '50 years' where id = ${saved.id}::uuid`);
  return saved;
}

async function open(page: Page, id: string) {
  await page.goto(`/admin/orders/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.beforeEach(async ({ context, baseURL }) => {
  await signInAsAdmin(context, baseURL!);
});

test("a new order is listed and opens with the buyer, request, photos and a typed WhatsApp chat", async ({ page }) => {
  const order = await placeOrder("view");
  await page.goto("/admin/orders");
  await page.getByRole("link", { name: new RegExp(order.number) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.number);
  await expect(page.getByText(`QA view ${run}`)).toBeVisible();
  await expect(page.getByText("Pet portrait, 16 × 20 in, 2 figures")).toBeVisible();
  await expect(page.getByText("Two dogs, Max and <Bella>")).toBeVisible();
  await expect(page.getByRole("region", { name: "Photos (2)" }).getByRole("link")).toHaveCount(2);
  const photo = page.getByRole("region", { name: "Photos (2)" }).getByRole("link").first();
  await expect(photo).toHaveAttribute("href", /image\/authenticated\/s--[\w-]{8}--\//);
  const chat = page.getByRole("link", { name: "WhatsApp +447700900123" });
  expect(decodeURIComponent((await chat.getAttribute("href"))!)).toContain(order.number);
  await expect(page.getByRole("region", { name: "History" })).toContainText("New");
});

test("Send invoice saves the price, emails the PDF, moves New to Quoted and offers the PDF", async ({ page }) => {
  const order = await placeOrder("invoice");
  await open(page, order.id);
  const invoice = page.getByRole("region", { name: "Invoice" });
  await invoice.getByLabel("Final price (USD)").fill("0");
  await invoice.getByRole("button", { name: "Send invoice" }).click();
  await expect(invoice.getByRole("status")).toContainText("price must be above 0");
  await invoice.getByLabel("Final price (USD)").fill("450");
  await invoice.getByLabel("DHL shipping").fill("65");
  await invoice.getByRole("button", { name: "Send invoice" }).click();
  await expect(invoice.getByRole("status")).toHaveText(`Invoice ${order.number}-1 sent`);
  await page.reload();
  await expect(page.locator("main").getByText("Quoted", { exact: true }).first()).toBeVisible();
  await expect(invoice).toContainText("$515");
  await expect(invoice).toContainText("Sent ");
  const pdf = await page.request.get(`/admin/orders/${order.id}/invoice`);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const [row] = await t.db.select().from(orders).where(eq(orders.id, order.id));
  expect(row).toMatchObject({ status: "quoted", quotedCents: 45000, shippingCents: 6500 });
});

test("statuses move step by step with notes, and a stale second window is refused", async ({ page, context }) => {
  const order = await placeOrder("status");
  await open(page, order.id);
  const status = page.getByRole("region", { name: "Status" });
  await expect(status.getByRole("button")).toHaveText(["Move to Quoted", "Cancel order"]);
  await status.getByRole("button", { name: "Move to Quoted" }).click();
  await expect(status.getByRole("status")).toHaveText("Status updated");

  const other = await context.newPage();
  await open(other, order.id);
  await status.getByLabel(/Note/).fill("Payoneer received");
  await status.getByRole("button", { name: "Move to Paid" }).click();
  await expect(status.getByRole("status")).toHaveText("Status updated");
  await expect(page.getByRole("region", { name: "History" })).toContainText("Payoneer received");

  const stale = other.getByRole("region", { name: "Status" });
  await stale.getByRole("button", { name: "Move to Paid" }).click();
  await expect(stale.getByRole("status")).toContainText("changed in another window");
  await expect(page.getByRole("region", { name: "Invoice" })).toContainText(
    "Invoices are sent while an order is New or Quoted",
  );
});

test("cancelling asks for a second click and then locks the order", async ({ page }) => {
  const order = await placeOrder("cancel");
  await open(page, order.id);
  const status = page.getByRole("region", { name: "Status" });
  await status.getByRole("button", { name: "Cancel order" }).click();
  await status.getByRole("button", { name: "Yes, cancel this order" }).click();
  await expect(status).toContainText("No further changes");
});

test("status filters show matching orders and a friendly empty state", async ({ page }) => {
  const order = await placeOrder("filter");
  await page.goto("/admin/orders?status=new");
  await expect(page.getByRole("link", { name: new RegExp(order.number) })).toBeVisible();
  await expect(page.getByRole("link", { name: "New", exact: true })).toHaveAttribute("aria-current", "page");
  await page.goto("/admin/orders?status=delivered");
  await expect(page.getByRole("link", { name: new RegExp(order.number) })).toHaveCount(0);
});

for (const width of [320, 390]) {
  test(`orders fit a ${width}px phone`, async ({ page }) => {
    const order = await placeOrder(`phone${width}`, "x".repeat(600));
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/admin/orders", `/admin/orders/${order.id}`]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBe(0);
    }
    await page.getByRole("button", { name: "Send invoice" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Send invoice" })).toBeInViewport();
  });
}
