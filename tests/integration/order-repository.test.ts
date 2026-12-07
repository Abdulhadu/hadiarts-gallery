import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { orderPhotos, orders, orderStatusHistory } from "@/db/schema";
import { createOrderRepository } from "@/modules/commission/order-repository";
import type { NewOrder } from "@/modules/commission/order-types";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

function newOrder(overrides: Partial<NewOrder> = {}): NewOrder {
  return {
    idempotencyKey: randomUUID(),
    customerName: "t_ Buyer",
    email: "buyer@example.com",
    whatsapp: "447700900123",
    country: "GB",
    notes: "Two dogs",
    selections: { type: "pet", sizeKey: "16x20", figures: 2, background: false, rush: false, estimateCents: null },
    photos: [
      { cloudinaryId: "hadiarts/orders/t/1", width: 800, height: 1000 },
      { cloudinaryId: "hadiarts/orders/t/2", width: 1200, height: 900 },
    ],
    ...overrides,
  };
}

describe.skipIf(!url)("order repository (database)", () => {
  let t: TestDb;
  const ids: string[] = [];

  beforeAll(async () => {
    t = await createTestDb(url!);
  });

  afterAll(async () => {
    if (ids.length) await t.db.delete(orders).where(inArray(orders.id, ids));
    await t?.cleanup();
  });

  it("saves the order, its photos and its first status together, numbered HA-<year>-NNNN", async () => {
    const saved = await createOrderRepository(t.db).createCommission(newOrder());
    ids.push(saved.id);
    expect(saved.created).toBe(true);
    expect(saved.number).toMatch(new RegExp(`^HA-${new Date().getFullYear()}-\\d{4,}$`));
    const [row] = await t.db.select().from(orders).where(eq(orders.id, saved.id));
    expect(row).toMatchObject({ status: "new", kind: "commission", country: "GB", whatsapp: "447700900123" });
    expect(await t.db.select().from(orderPhotos).where(eq(orderPhotos.orderId, saved.id))).toHaveLength(2);
    const history = await t.db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, saved.id));
    expect(history).toMatchObject([{ fromStatus: null, toStatus: "new", changedBy: "buyer" }]);
  });

  it("returns the first order for a repeated key, even when both arrive at once", async () => {
    const repo = createOrderRepository(t.db);
    const order = newOrder();
    const [a, b] = await Promise.all([repo.createCommission(order), repo.createCommission(order)]);
    ids.push(a.id);
    expect(a.number).toBe(b.number);
    expect([a.created, b.created].sort()).toEqual([false, true]);
    const rows = await t.db.select().from(orders).where(eq(orders.idempotencyKey, order.idempotencyKey));
    expect(rows).toHaveLength(1);
    expect(await t.db.select().from(orderPhotos).where(eq(orderPhotos.orderId, a.id))).toHaveLength(2);
  });

  it("gives every order a new number", async () => {
    const repo = createOrderRepository(t.db);
    const [x, y] = await Promise.all([repo.createCommission(newOrder()), repo.createCommission(newOrder())]);
    ids.push(x.id, y.id);
    expect(x.number).not.toBe(y.number);
  });
});
