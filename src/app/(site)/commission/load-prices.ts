import "server-only";
import type { PriceRow } from "@/modules/commission/commission-types";
import { hasDatabase, priceService } from "@/modules/services";

export async function loadPrices(): Promise<PriceRow[]> {
  if (!hasDatabase()) return [];
  const result = await priceService().listActive();
  if (!result.ok)
    throw new Error(
      "The price list could not be loaded. If you just updated the code, run pnpm db:migrate and restart.",
    );
  return result.data;
}
