import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth, { type Session } from "next-auth";
import Resend from "next-auth/providers/resend";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";
import { requireEnv } from "@/lib/env";
import { isAdminEmail } from "@/modules/auth/admin-email";
import { authConfig } from "./auth.config";

const DEFAULT_FROM = "HadiArts Gallery <onboarding@resend.dev>";

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  ...authConfig,
  secret: requireEnv("AUTH_SECRET"),
  adapter: DrizzleAdapter(db(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [Resend({ apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM ?? DEFAULT_FROM })],
  callbacks: {
    ...authConfig.callbacks,
    signIn: ({ user }) => isAdminEmail(user.email, process.env.ADMIN_EMAIL),
  },
}));

export async function requireAdmin(): Promise<Session> {
  const session = await auth();
  if (!session || !isAdminEmail(session.user?.email, process.env.ADMIN_EMAIL)) redirect("/admin/sign-in");
  return session;
}
