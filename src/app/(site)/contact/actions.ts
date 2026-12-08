"use server";

import { contactService } from "@/modules/services";

export type ContactResult = { ok: true } | { ok: false; error: string };

export async function sendContact(input: unknown): Promise<ContactResult> {
  const result = await contactService().submit(input);
  return result.ok ? { ok: true } : { ok: false, error: result.error.message };
}
