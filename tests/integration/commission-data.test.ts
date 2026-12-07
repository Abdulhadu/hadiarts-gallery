import { sql } from "drizzle-orm";
import { createPriceRepository } from "@/modules/commission/price-repository";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

describe.skipIf(!url)("commission data (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("seeds the five painting sizes, unpriced until Hadi fills them", async () => {
    const result = await t.db.execute(sql`
      select o.size_key, o.label, o.width_cm, o.height_cm, o.background_change_cents
      from commission_options o join product_types p on p.id = o.product_type_id
      where p.key = 'painting' order by o.width_cm * o.height_cm`);
    const rows = (result as unknown as { rows: Record<string, unknown>[] }).rows;
    expect(rows.map((r) => r.size_key)).toEqual(["12x16", "16x20", "18x24", "24x36", "30x40"]);
    expect(rows[0]).toMatchObject({ label: "12 × 16 in", width_cm: 30, height_cm: 41, background_change_cents: 0 });
  });

  it("allows a size without a price and numbers orders from a sequence", async () => {
    await t.db.execute(sql`update commission_options set base_price_cents = null where size_key = '12x16'`);
    const a = await t.db.execute(sql`select nextval('order_number_seq')::int as n`);
    const b = await t.db.execute(sql`select nextval('order_number_seq')::int as n`);
    const [first, second] = [a, b].map((r) => (r as unknown as { rows: { n: number }[] }).rows[0]!.n);
    expect(second).toBe(first! + 1);
  });
});

describe.skipIf(!url)("price repository (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
  });

  afterAll(async () => {
    const repo = createPriceRepository(t.db);
    await repo.update("30x40", {
      basePriceCents: null,
      extraFigureCents: 0,
      backgroundChangeCents: 0,
      rushCents: 0,
      isActive: true,
    });
    await t?.cleanup();
  });

  it("lists painting sizes smallest first and saves a price for one size only", async () => {
    const repo = createPriceRepository(t.db);
    expect((await repo.list()).map((r) => r.sizeKey)).toEqual(["12x16", "16x20", "18x24", "24x36", "30x40"]);
    const update = {
      basePriceCents: 90000,
      extraFigureCents: 15000,
      backgroundChangeCents: 5000,
      rushCents: 10000,
      isActive: false,
    };
    expect(await repo.update("30x40", update)).toBe(true);
    const rows = await repo.list();
    expect(rows.find((r) => r.sizeKey === "30x40")).toMatchObject({ ...update, label: "30 × 40 in", widthCm: 76 });
    expect(rows.find((r) => r.sizeKey === "24x36")?.basePriceCents).not.toBe(90000);
    expect(await repo.update("99x99", update)).toBe(false);
  });
});
