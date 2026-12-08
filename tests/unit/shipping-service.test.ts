import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RateTable, ShippingRate } from "@/modules/shipping/estimate";
import { createShippingService, type ShippingStore } from "@/modules/shipping/shipping-service";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const ZONE = "0b0c1a52-6a3c-4d1e-9a51-2f0f6a8f4e11";

class Store implements ShippingStore {
  table: RateTable = [{ id: ZONE, name: "North America", countries: ["US", "CA"], rates: [] }];
  zones: unknown[] = [];
  rates: { zoneId: string; rate: Omit<ShippingRate, "id"> }[] = [];
  async list() {
    return this.table;
  }
  async saveZone(zone: { id?: string; name: string; countries: string[] }) {
    this.zones.push(zone);
    return "ok" as const;
  }
  async deleteZone() {
    return true;
  }
  async addRate(zoneId: string, rate: Omit<ShippingRate, "id">) {
    this.rates.push({ zoneId, rate });
    return zoneId === ZONE;
  }
  async deleteRate() {
    return true;
  }
}

let store: Store;
beforeEach(() => {
  store = new Store();
});

describe("shipping zones", () => {
  it("cleans the country list: codes in any case, commas or spaces, no repeats", async () => {
    const result = await createShippingService(store).saveZone({ name: " Europe ", countries: "gb, de  FR,gb" });
    expect(result.ok).toBe(true);
    expect(store.zones[0]).toEqual({ name: "Europe", countries: ["GB", "DE", "FR"] });
  });

  it("refuses unknown codes, an empty list and a country that already sits in another zone", async () => {
    const service = createShippingService(store);
    const unknown = await service.saveZone({ name: "Europe", countries: "GB, XX" });
    expect(!unknown.ok && unknown.error.message).toContain("XX");
    const empty = await service.saveZone({ name: "Europe", countries: " " });
    expect(!empty.ok && empty.error.code).toBe("VALIDATION");
    const taken = await service.saveZone({ name: "Everywhere", countries: "GB, US" });
    expect(!taken.ok && taken.error.message).toBe("United States is already in North America.");
    expect(store.zones).toHaveLength(0);
  });

  it("lets a zone keep its own countries when it is edited", async () => {
    const result = await createShippingService(store).saveZone({
      id: ZONE,
      name: "USA and Canada",
      countries: "US, CA, MX",
    });
    expect(result.ok).toBe(true);
  });
});

describe("shipping rates", () => {
  it("stores dollars as cents for a package type and maximum size", async () => {
    const result = await createShippingService(store).addRate({
      zoneId: ZONE,
      packageType: "tube",
      maxSizeCm: "80",
      min: "45",
      max: "60.50",
    });
    expect(result.ok).toBe(true);
    expect(store.rates[0]).toEqual({
      zoneId: ZONE,
      rate: { packageType: "tube", maxSizeCm: 80, minCents: 4500, maxCents: 6050 },
    });
  });

  it("refuses a minimum above the maximum, a zero price, a silly size and an unknown package", async () => {
    const service = createShippingService(store);
    for (const input of [
      { min: "70", max: "60" },
      { min: "0", max: "60" },
      { min: "4,5", max: "60" },
      { maxSizeCm: "5" },
      { maxSizeCm: "abc" },
      { packageType: "envelope" },
    ]) {
      const result = await service.addRate({
        zoneId: ZONE,
        packageType: "tube",
        maxSizeCm: "80",
        min: "45",
        max: "60",
        ...input,
      });
      expect(result.ok, JSON.stringify(input)).toBe(false);
    }
    expect(store.rates).toHaveLength(0);
  });

  it("reports a missing zone", async () => {
    const result = await createShippingService(store).addRate({
      zoneId: "11111111-1111-4111-8111-111111111111",
      packageType: "tube",
      maxSizeCm: "80",
      min: "45",
      max: "60",
    });
    expect(!result.ok && result.error.code).toBe("NOT_FOUND");
  });
});
