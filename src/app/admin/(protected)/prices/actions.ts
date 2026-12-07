"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { priceFromForm } from "@/modules/commission/price-service";
import { priceService } from "@/modules/services";

export type PriceState = { ok?: boolean; error?: string };

export async function savePrice(_previous: PriceState, form: FormData): Promise<PriceState> {
  await requireAdmin();
  const result = await priceService().save(priceFromForm(form));
  if (!result.ok) return { error: result.error.message };
  revalidatePath("/commission");
  revalidatePath("/admin/prices");
  return { ok: true };
}
