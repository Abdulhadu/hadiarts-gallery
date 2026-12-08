import { asc, eq } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { shippingRates, shippingZones } from "@/db/schema";
import type { RateTable, ShippingRate } from "./estimate";
import type { ShippingStore, ZoneInput } from "./shipping-service";

function pgCode(error: unknown): string | undefined {
  const cause = (error as { cause?: { code?: unknown } }).cause;
  const code = (error as { code?: unknown }).code ?? cause?.code;
  return typeof code === "string" ? code : undefined;
}

export function createShippingRepository(db: Database): ShippingStore {
  return {
    async list(): Promise<RateTable> {
      const [zones, rates] = await Promise.all([
        db.select().from(shippingZones).orderBy(asc(shippingZones.name)),
        db
          .select()
          .from(shippingRates)
          .orderBy(asc(shippingRates.packageType), asc(shippingRates.maxSizeCm), asc(shippingRates.id)),
      ]);
      return zones.map((zone) => ({
        id: zone.id,
        name: zone.name,
        countries: zone.countries,
        rates: rates
          .filter((r) => r.zoneId === zone.id)
          .map(({ id, packageType, maxSizeCm, minCents, maxCents }) => ({
            id,
            packageType,
            maxSizeCm,
            minCents,
            maxCents,
          })),
      }));
    },

    async saveZone(zone: ZoneInput) {
      try {
        if (zone.id) {
          const updated = await db
            .update(shippingZones)
            .set({ name: zone.name, countries: zone.countries })
            .where(eq(shippingZones.id, zone.id))
            .returning({ id: shippingZones.id });
          return updated.length ? "ok" : "missing";
        }
        await db.insert(shippingZones).values({ name: zone.name, countries: zone.countries });
        return "ok";
      } catch (error) {
        if (pgCode(error) === "23505") return "duplicate-name";
        throw error;
      }
    },

    async deleteZone(id: string) {
      const deleted = await db
        .delete(shippingZones)
        .where(eq(shippingZones.id, id))
        .returning({ id: shippingZones.id });
      return deleted.length > 0;
    },

    async addRate(zoneId: string, rate: Omit<ShippingRate, "id">) {
      try {
        await db.insert(shippingRates).values({ zoneId, ...rate });
        return true;
      } catch (error) {
        if (pgCode(error) === "23503") return false;
        throw error;
      }
    },

    async deleteRate(id: string) {
      const deleted = await db
        .delete(shippingRates)
        .where(eq(shippingRates.id, id))
        .returning({ id: shippingRates.id });
      return deleted.length > 0;
    },
  };
}
