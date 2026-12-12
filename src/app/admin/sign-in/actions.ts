"use server";

import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import { signIn } from "@/auth";
import { isAdminEmail } from "@/modules/auth/admin-email";
import { allowRequest, requestIp } from "@/modules/security/request-guard";

export type SignInState = { error?: string };

const emailField = z.email();
const TOO_MANY = "Too many sign-in requests. Please wait 15 minutes and try again.";

export async function requestSignInLink(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = emailField.safeParse(String(formData.get("email") ?? "").trim());
  if (!parsed.success) return { error: "Enter a valid email address" };
  if (!(await allowRequest("signinIp", await requestIp()))) return { error: TOO_MANY };
  if (!isAdminEmail(parsed.data, process.env.ADMIN_EMAIL)) redirect("/admin/check-email");
  if (!(await allowRequest("signin", parsed.data))) return { error: TOO_MANY };
  await signIn("resend", { email: parsed.data, redirectTo: "/admin" });
  return {};
}
