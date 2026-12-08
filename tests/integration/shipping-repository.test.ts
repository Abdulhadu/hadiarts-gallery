import { randomUUID } from "node:crypto";
import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { shippingZones } from "@/db/schema";
import { createShippingRepository } from "@/modules/shipping/shipping-repository";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const tag = `t_${randomUUID().slice(0, 6)}`;

describe.skipIf(!url)("shipping repository (database)", () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb(url!);
  });

  afterAll(async () => {
    await t.db.delete(shippingZones).where(like(shippingZones.name, `${tag}%`));
    await t?.cleanup();
  });

  it("saves zones with rates and reads them back in one go, rates smallest first", async () => {
    const repo = createShippingRepository(t.db);
    expect(await repo.saveZone({ name: `${tag} Americas`, countries: ["US", "CA"] })).toBe("ok");
    const zone = (await repo.list()).find((z) => z.name === `${tag} Americas`)!;
    expect(await repo.addRate(zone.id, { packageType: "tube", maxSizeCm: 120, minCents: 6500, maxCents: 8000 })).toBe(
      true,
    );
    expect(await repo.addRate(zone.id, { packageType: "tube", maxSizeCm: 80, minCents: 4500, maxCents: 6000 })).toBe(
      true,
    );
    const read = (await repo.list()).find((z) => z.id === zone.id)!;
    expect(read.countries).toEqual(["US", "CA"]);
    expect(read.rates.map((r) => r.maxSizeCm)).toEqual([80, 120]);
  });

  it("renames a zone, refuses a duplicate name, and deletes a zone with its rates", async () => {
    const repo = createShippingRepository(t.db);
    await repo.saveZone({ name: `${tag} Gulf`, countries: ["AE"] });
    const gulf = (await repo.list()).find((z) => z.name === `${tag} Gulf`)!;
    expect(await repo.saveZone({ id: gulf.id, name: `${tag} Gulf states`, countries: ["AE", "QA"] })).toBe("ok");
    expect(await repo.saveZone({ name: `${tag} Gulf states`, countries: ["OM"] })).toBe("duplicate-name");
    expect(await repo.saveZone({ id: randomUUID(), name: `${tag} Ghost`, countries: ["OM"] })).toBe("missing");
    await repo.addRate(gulf.id, { packageType: "crate", maxSizeCm: 100, minCents: 9000, maxCents: 11000 });
    const rateId = (await repo.list()).find((z) => z.id === gulf.id)!.rates[0]!.id;
    expect(await repo.deleteRate(rateId)).toBe(true);
    expect(await repo.deleteZone(gulf.id)).toBe(true);
    expect((await repo.list()).some((z) => z.id === gulf.id)).toBe(false);
    expect(await repo.addRate(gulf.id, { packageType: "tube", maxSizeCm: 80, minCents: 1, maxCents: 2 })).toBe(false);
  });
});
