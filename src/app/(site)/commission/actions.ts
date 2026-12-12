"use server";

import { createPrivateUploadSignature, type PrivateUploadSignature } from "@/lib/cloudinary";
import { verifyTurnstile } from "@/lib/turnstile";
import { createPhotoSession, readPhotoSession } from "@/modules/commission/photo-session";
import { allowRequest, requestIp } from "@/modules/security/request-guard";
import { cloudinaryConfig, orderService, photoSessionSecret, turnstileSecret } from "@/modules/services";

export type UploadPermit = { ok: true; token: string; upload: PrivateUploadSignature } | { ok: false; error: string };
export type PlaceResult = { ok: true; number: string } | { ok: false; error: string; fields?: Record<string, string> };

export async function startPhotoSession(turnstileToken: string): Promise<UploadPermit> {
  if (!(await allowRequest("photo", await requestIp()))) {
    return { ok: false, error: "Too many tries from this connection. Please wait an hour and try again." };
  }
  if (!(await verifyTurnstile(String(turnstileToken ?? ""), turnstileSecret()))) {
    return { ok: false, error: "The security check did not pass. Please try again." };
  }
  const session = createPhotoSession(photoSessionSecret(), new Date());
  return {
    ok: true,
    token: session.token,
    upload: createPrivateUploadSignature(cloudinaryConfig(), session.folder, new Date()),
  };
}

export async function refreshUploadPermit(token: string): Promise<UploadPermit> {
  const session = readPhotoSession(String(token ?? ""), photoSessionSecret(), new Date());
  if (!session) return { ok: false, error: "This form has expired. Reload the page to start again." };
  return { ok: true, token, upload: createPrivateUploadSignature(cloudinaryConfig(), session.folder, new Date()) };
}

function fieldMessages(details: unknown): Record<string, string> | undefined {
  if (!Array.isArray(details)) return undefined;
  const fields: Record<string, string> = {};
  for (const issue of details as { path?: unknown[]; message?: unknown }[]) {
    const key = issue.path?.[0];
    if (typeof key === "string" && typeof issue.message === "string") fields[key] ??= issue.message;
  }
  return Object.keys(fields).length ? fields : undefined;
}

export async function placeOrder(input: unknown): Promise<PlaceResult> {
  if (!(await allowRequest("order", await requestIp()))) {
    return { ok: false, error: "Too many orders from this connection. Please wait an hour or message us on WhatsApp." };
  }
  const result = await orderService().place(input);
  if (result.ok) return { ok: true, number: result.data.number };
  const fields = fieldMessages(result.error.details);
  return { ok: false, error: result.error.message, ...(fields ? { fields } : {}) };
}
