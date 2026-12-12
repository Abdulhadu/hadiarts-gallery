"use server";

import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import { signIn } from "@/auth";
import { isAdminEmail } from "@/modules/auth/admin-email";

export type SignInState = { error?: string };

const emailField = z.email();

export async function requestSignInLink(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = emailField.safeParse(String(formData.get("email") ?? "").trim());
  if (!parsed.success) return { error: "Enter a valid email address" };
  if (!isAdminEmail(parsed.data, process.env.ADMIN_EMAIL)) redirect("/admin/check-email");
  await signIn("resend", { email: parsed.data, redirectTo: "/admin" });
  return {};
}
