import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { invoices, orders, orderStatusHistory } from "@/db/schema";
import { createOrderRepository } from "@/modules/commission/order-repository";
import { createOrderAdminRepository } from "@/modules/orders/order-admin-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const tag = `t_${randomUUID().slice(0, 6)}`;

async function place(t: TestDb, name: string) {
  return createOrderRepository(t.db).createCommission({
    idempotencyKey: randomUUID(),
    customerName: `${tag} ${name}`,
    email: `${tag}-${name}@example.com`,
    whatsapp: null,
    country: "US",
    notes: null,
    selections: { type: "pet", sizeKey: "16x20", figures: 1, background: false, rush: false, estimateCents: null },
    photos: [{ cloudinaryId: `hadiarts/orders/${tag}/${name}`, width: 800, height: 1000 }],
  });
}

describe.skipIf(!url)("order admin repository (database)", () => {
  let t: TestDb;
  const ids: string[] = [];

  beforeAll(async () => {
    t = await createTestDb(url!);
    for (const name of ["a", "b", "c"]) ids.push((await place(t, name)).id);
    await t.db.execute(
      sql`update orders set created_at = '2030-01-01T00:00:00Z' where id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})`,
    );
  });

  afterAll(async () => {
    await t.db.delete(invoices).where(inArray(invoices.orderId, ids));
    await t.db.delete(orders).where(inArray(orders.id, ids));
    await t?.cleanup();
  });

  it("pages newest first without skipping orders that share a timestamp", async () => {
    const repo = createOrderAdminRepository(t.db);
    const first = await repo.list({ limit: 2 });
    const second = await repo.list({ limit: 2, after: { createdAt: first[1]!.createdAt, id: first[1]!.id } });
    const seen = [...first, ...second].map((o) => o.id).filter((id) => ids.includes(id));
    expect(new Set(seen).size).toBe(3);
    expect(first[0]).toMatchObject({
      status: "new",
      country: "US",
      typeKey: "pet",
      sizeKey: "16x20",
      sizeText: "16 × 20 in",
      photoCount: 1,
    });
  });

  it("filters by status", async () => {
    const repo = createOrderAdminRepository(t.db);
    const quoted = await repo.list({ status: "quoted", limit: 50 });
    expect(quoted.some((o) => ids.includes(o.id))).toBe(false);
  });

  it("records an invoice, moves New to Quoted once, and numbers re-sends", async () => {
    const repo = createOrderAdminRepository(t.db);
    const first = await repo.recordInvoice(ids[0]!, {
      quotedCents: 45000,
      shippingCents: 6500,
      by: "hadi@example.com",
    });
    const second = await repo.recordInvoice(ids[0]!, {
      quotedCents: 40000,
      shippingCents: 6500,
      by: "hadi@example.com",
    });
    expect(first).toMatchObject({ status: "quoted", amountCents: 51500 });
    expect(typeof first === "object" && first.invoiceNumber).toMatch(/-1$/);
    expect(typeof second === "object" && second.invoiceNumber).toMatch(/-2$/);
    const detail = await repo.detail(ids[0]!);
    expect(detail).toMatchObject({ status: "quoted", quotedCents: 40000, shippingCents: 6500 });
    expect(detail!.invoices.map((i) => i.amountCents)).toEqual([51500, 46500]);
    expect(detail!.history.map((h) => [h.fromStatus, h.toStatus, h.changedBy])).toEqual([
      [null, "new", "buyer"],
      ["new", "quoted", "hadi@example.com"],
    ]);
    await repo.markInvoiceSent(second && typeof second === "object" ? second.invoiceNumber : "");
    expect((await repo.detail(ids[0]!))!.invoices[1]!.sentAt).toBeInstanceOf(Date);
  });

  it("changes status only from the status the screen showed, and stamps paid invoices", async () => {
    const repo = createOrderAdminRepository(t.db);
    expect(await repo.changeStatus(ids[0]!, "new", "paid", "hadi@example.com")).toBe("conflict");
    expect(await repo.changeStatus(ids[0]!, "quoted", "paid", "hadi@example.com", "Payoneer received")).toBe("ok");
    const [row] = await t.db.select().from(invoices).where(eq(invoices.orderId, ids[0]!)).limit(1);
    expect(row!.paidAt).toBeInstanceOf(Date);
    const history = await t.db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, ids[0]!));
    expect(history.at(-1)).toMatchObject({ fromStatus: "quoted", toStatus: "paid", note: "Payoneer received" });
    expect(await repo.changeStatus(ids[0]!, "paid", "quoted", "hadi@example.com")).toBe("ok");
    const [undone] = await t.db.select().from(invoices).where(eq(invoices.orderId, ids[0]!)).limit(1);
    expect(undone!.paidAt).toBeNull();
    expect(await repo.changeStatus(randomUUID(), "new", "quoted", "x")).toBe("missing");
  });

  it("lets only one of two simultaneous changes win", async () => {
    const repo = createOrderAdminRepository(t.db);
    const results = await Promise.all([
      repo.changeStatus(ids[1]!, "new", "quoted", "tab-1"),
      repo.changeStatus(ids[1]!, "new", "cancelled", "tab-2"),
    ]);
    expect(results.sort()).toEqual(["conflict", "ok"]);
    const history = await t.db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, ids[1]!));
    expect(history).toHaveLength(2);
  });

  it("refuses an invoice for an order past Quoted or missing", async () => {
    const repo = createOrderAdminRepository(t.db);
    await repo.changeStatus(ids[2]!, "new", "cancelled", "hadi@example.com");
    expect(await repo.recordInvoice(ids[2]!, { quotedCents: 1000, shippingCents: 0, by: "x" })).toBe("conflict");
    expect(await repo.recordInvoice(randomUUID(), { quotedCents: 1000, shippingCents: 0, by: "x" })).toBe("missing");
  });
});
