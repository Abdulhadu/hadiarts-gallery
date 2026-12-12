import { z } from "@/lib/zod";
import { COUNTRY_CODES, countryName } from "@/lib/countries";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { parsePrice } from "@/lib/money";
import { PACKAGE_TYPES, type RateTable, type ShippingRate } from "./estimate";

export type ZoneInput = { id?: string; name: string; countries: string[] };

export interface ShippingStore {
  list(): Promise<RateTable>;
  saveZone(zone: ZoneInput): Promise<"ok" | "duplicate-name" | "missing">;
  deleteZone(id: string): Promise<boolean>;
  addRate(zoneId: string, rate: Omit<ShippingRate, "id">): Promise<boolean>;
  deleteRate(id: string): Promise<boolean>;
}

const MAX_CENTS = 10_000_000;
const KNOWN = new Set(COUNTRY_CODES);

const zoneInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Name the zone").max(80),
  countries: z.string().max(2000),
});

const rateInput = z.object({
  zoneId: z.uuid(),
  packageType: z.enum(PACKAGE_TYPES, "Choose tube, crate or box"),
  maxSizeCm: z.coerce.number().int("Size in whole centimetres").min(10, "At least 10 cm").max(400, "At most 400 cm"),
  min: z.string().max(20),
  max: z.string().max(20),
});

function parseCountries(raw: string): string[] {
  const codes = raw
    .toUpperCase()
    .split(/[\s,;]+/)
    .filter(Boolean);
  const unknown = codes.filter((c) => !KNOWN.has(c));
  if (unknown.length)
    throw new AppError(
      "VALIDATION",
      `Unknown country codes: ${unknown.join(", ")}. Use 2-letter codes like US, GB, AE.`,
    );
  if (!codes.length) throw new AppError("VALIDATION", "Add at least one country code");
  return [...new Set(codes)];
}

export function createShippingService(store: ShippingStore) {
  return {
    table(): Promise<Result<RateTable>> {
      return withErrorHandling("shipping.table", () => store.list());
    },

    saveZone(raw: unknown): Promise<Result<true>> {
      return withErrorHandling("shipping.saveZone", async () => {
        const parsed = zoneInput.safeParse(raw);
        if (!parsed.success)
          throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Check the zone", parsed.error.issues);
        const countries = parseCountries(parsed.data.countries);
        for (const other of await store.list()) {
          if (other.id === parsed.data.id) continue;
          const clash = countries.find((c) => other.countries.includes(c));
          if (clash) throw new AppError("VALIDATION", `${countryName(clash)} is already in ${other.name}.`);
        }
        const saved = await store.saveZone({
          ...(parsed.data.id ? { id: parsed.data.id } : {}),
          name: parsed.data.name,
          countries,
        });
        if (saved === "duplicate-name") throw new AppError("VALIDATION", "Another zone already has that name");
        if (saved === "missing") throw new AppError("NOT_FOUND", "Zone not found");
        return true as const;
      });
    },

    deleteZone(id: string): Promise<Result<true>> {
      return withErrorHandling("shipping.deleteZone", async () => {
        if (!z.uuid().safeParse(id).success || !(await store.deleteZone(id)))
          throw new AppError("NOT_FOUND", "Zone not found");
        return true as const;
      });
    },

    addRate(raw: unknown): Promise<Result<true>> {
      return withErrorHandling("shipping.addRate", async () => {
        const parsed = rateInput.safeParse(raw);
        if (!parsed.success)
          throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Check the rate", parsed.error.issues);
        const cents = z.number().int().min(1).max(MAX_CENTS);
        const min = cents.safeParse(parsePrice(parsed.data.min));
        const max = cents.safeParse(parsePrice(parsed.data.max));
        if (!min.success || !max.success) throw new AppError("VALIDATION", "Enter prices like 45 or 60.50, above 0");
        if (min.data > max.data) throw new AppError("VALIDATION", "The lowest price must not be above the highest");
        const added = await store.addRate(parsed.data.zoneId, {
          packageType: parsed.data.packageType,
          maxSizeCm: parsed.data.maxSizeCm,
          minCents: min.data,
          maxCents: max.data,
        });
        if (!added) throw new AppError("NOT_FOUND", "Zone not found");
        return true as const;
      });
    },

    deleteRate(id: string): Promise<Result<true>> {
      return withErrorHandling("shipping.deleteRate", async () => {
        if (!z.uuid().safeParse(id).success || !(await store.deleteRate(id)))
          throw new AppError("NOT_FOUND", "Rate not found");
        return true as const;
      });
    },
  };
}
