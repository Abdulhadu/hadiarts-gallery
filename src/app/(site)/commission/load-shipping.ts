import "server-only";
import type { RateTable } from "@/modules/shipping/estimate";
import { hasDatabase, shippingService } from "@/modules/services";

export async function loadRateTable(): Promise<RateTable> {
  if (!hasDatabase()) return [];
  const result = await shippingService().table();
  if (!result.ok)
    throw new Error(
      "The shipping rates could not be loaded. If you just updated the code, run pnpm db:migrate and restart.",
    );
  return result.data;
}
