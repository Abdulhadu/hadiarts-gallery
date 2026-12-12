"use server";

import { allowRequest, requestIp } from "@/modules/security/request-guard";
import { contactService } from "@/modules/services";

export type ContactResult = { ok: true } | { ok: false; error: string };

export async function sendContact(input: unknown): Promise<ContactResult> {
  if (!(await allowRequest("contact", await requestIp()))) {
    return {
      ok: false,
      error: "Too many messages from this connection. Please wait an hour or message us on WhatsApp.",
    };
  }
  const result = await contactService().submit(input);
  return result.ok ? { ok: true } : { ok: false, error: result.error.message };
}
