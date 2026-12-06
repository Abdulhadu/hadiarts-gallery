import { existsSync } from "node:fs";
import type { BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const COOKIE = "authjs.session-token";

export const e2eDatabaseUrl = process.env.DATABASE_URL;

export async function signInAsAdmin(context: BrowserContext, baseURL: string): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const secret = process.env.AUTH_SECRET;
  if (!email || !secret) throw new Error("ADMIN_EMAIL and AUTH_SECRET are needed for admin e2e tests");
  const value = await encode({ token: { email, sub: "e2e-admin" }, secret, salt: COOKIE, maxAge: 3600 });
  await context.addCookies([{ name: COOKIE, value, url: baseURL, httpOnly: true, sameSite: "Lax" }]);
}
