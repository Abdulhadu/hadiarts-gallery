import type { NextAuthConfig } from "next-auth";
import { isAdminEmail } from "@/modules/auth/admin-email";

const PUBLIC_ADMIN_PATHS = ["/admin/sign-in", "/admin/check-email"];

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/admin/sign-in", verifyRequest: "/admin/check-email", error: "/admin/sign-in" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      if (PUBLIC_ADMIN_PATHS.some((path) => request.nextUrl.pathname.startsWith(path))) return true;
      return isAdminEmail(auth?.user?.email, process.env.ADMIN_EMAIL);
    },
  },
} satisfies NextAuthConfig;
