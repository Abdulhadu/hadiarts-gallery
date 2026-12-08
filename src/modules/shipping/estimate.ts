export const PACKAGE_TYPES = ["tube", "crate", "box"] as const;
export type PackageType = (typeof PACKAGE_TYPES)[number];

export const PACKAGE_LABELS: Record<PackageType, string> = {
  tube: "Rolled in a tube",
  crate: "Stretched, in a wooden crate",
  box: "In a box",
};

export type ShippingRate = {
  id: string;
  packageType: PackageType;
  maxSizeCm: number;
  minCents: number;
  maxCents: number;
};
export type ShippingZone = { id: string; name: string; countries: string[]; rates: ShippingRate[] };
export type RateTable = ShippingZone[];

export type ShippingOption = { packageType: PackageType; minCents: number; maxCents: number };

export type ShippingEstimate =
  | { kind: "estimate"; zone: string; options: ShippingOption[] }
  | { kind: "quote"; reason: "no-zone" | "no-rate" | "too-large" };

export function estimateShipping(
  table: RateTable,
  country: string,
  size: { widthCm: number; heightCm: number },
): ShippingEstimate {
  const code = country.toUpperCase();
  const zone = table.find((z) => z.countries.includes(code));
  if (!zone) return { kind: "quote", reason: "no-zone" };
  if (zone.rates.length === 0) return { kind: "quote", reason: "no-rate" };
  const longest = Math.max(size.widthCm, size.heightCm);
  const options = PACKAGE_TYPES.flatMap((packageType) => {
    const fitting = zone.rates
      .filter((r) => r.packageType === packageType && r.maxSizeCm >= longest)
      .sort((a, b) => a.maxSizeCm - b.maxSizeCm)[0];
    return fitting ? [{ packageType, minCents: fitting.minCents, maxCents: fitting.maxCents }] : [];
  });
  if (options.length === 0) return { kind: "quote", reason: "too-large" };
  return { kind: "estimate", zone: zone.name, options };
}
