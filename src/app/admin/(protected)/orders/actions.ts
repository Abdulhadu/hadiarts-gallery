"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { orderAdminService } from "@/modules/services";

export type ActionState = { ok?: boolean; message?: string; error?: string };

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function refresh(id: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
}

export async function moveOrder(_previous: ActionState, form: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const id = text(form, "id");
  const result = await orderAdminService().move(
    { id, from: text(form, "from"), to: text(form, "to"), note: text(form, "note") },
    session.user?.email ?? "admin",
  );
  if (!result.ok) return { error: result.error.message };
  refresh(id);
  return { ok: true, message: "Status updated" };
}

export async function sendInvoice(_previous: ActionState, form: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const id = text(form, "id");
  const result = await orderAdminService().sendInvoice(
    { id, price: text(form, "price"), shipping: text(form, "shipping") },
    session.user?.email ?? "admin",
  );
  if (!result.ok) return { error: result.error.message };
  refresh(id);
  return result.data.sent
    ? { ok: true, message: `Invoice ${result.data.invoiceNumber} sent` }
    : { error: `Invoice ${result.data.invoiceNumber} was saved, but the email did not go out. Press Send again.` };
}
