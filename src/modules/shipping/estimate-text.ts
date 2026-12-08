import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { PACKAGE_LABELS, type ShippingEstimate } from "./estimate";

export function estimateText(estimate: ShippingEstimate, country: string): string[] {
  if (estimate.kind === "estimate") {
    return estimate.options.map(
      (o) => `${PACKAGE_LABELS[o.packageType]}: ${formatMoney(o.minCents, "USD")} to ${formatMoney(o.maxCents, "USD")}`,
    );
  }
  const quote = `Hadi will quote shipping to ${countryName(country)} with your invoice.`;
  return [estimate.reason === "too-large" ? `This size ships specially. ${quote}` : quote];
}
