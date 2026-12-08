"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { shippingService } from "@/modules/services";

export type ShippingState = { ok?: boolean; error?: string; values?: Record<string, string>; at?: number };

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function done(
  result: { ok: true } | { ok: false; error: { message: string } },
  values?: Record<string, string>,
): ShippingState {
  if (!result.ok) return { error: result.error.message, at: Date.now(), ...(values ? { values } : {}) };
  revalidatePath("/admin/shipping");
  revalidatePath("/pricing");
  revalidatePath("/commission");
  return { ok: true, at: Date.now() };
}

export async function saveZone(_previous: ShippingState, form: FormData): Promise<ShippingState> {
  await requireAdmin();
  const id = text(form, "id");
  const values = { name: text(form, "name"), countries: text(form, "countries") };
  return done(await shippingService().saveZone({ ...(id ? { id } : {}), ...values }), values);
}

export async function deleteZone(_previous: ShippingState, form: FormData): Promise<ShippingState> {
  await requireAdmin();
  return done(await shippingService().deleteZone(text(form, "id")));
}

export async function addRate(_previous: ShippingState, form: FormData): Promise<ShippingState> {
  await requireAdmin();
  const values = {
    packageType: text(form, "packageType"),
    maxSizeCm: text(form, "maxSizeCm"),
    min: text(form, "min"),
    max: text(form, "max"),
  };
  return done(await shippingService().addRate({ zoneId: text(form, "zoneId"), ...values }), values);
}

export async function deleteRate(_previous: ShippingState, form: FormData): Promise<ShippingState> {
  await requireAdmin();
  return done(await shippingService().deleteRate(text(form, "id")));
}
