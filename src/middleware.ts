import NextAuth from "next-auth";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { edgeShortcut } from "@/modules/ops/edge-shortcuts";
import { authConfig } from "./auth.config";

type Middleware = (request: NextRequest, event: NextFetchEvent) => Promise<Response | undefined>;

const adminGuard = NextAuth(authConfig).auth as unknown as Middleware;

export default async function middleware(request: NextRequest, event: NextFetchEvent) {
  const shortcut = edgeShortcut(request.nextUrl.pathname);
  if (shortcut?.kind === "gone")
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=86400" } });
  if (shortcut?.kind === "redirect") return NextResponse.redirect(new URL(shortcut.to, request.url), 301);
  if (request.nextUrl.pathname.startsWith("/admin")) return adminGuard(request, event);
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/((?:\\.env|\\.git/|wp-|product/|tag/|shop|api/(?!auth/)|config\\.json|appsettings\\.json|env\\.js|runtime-config\\.js|openapi\\.json).*)",
    "/(.*\\.php)",
    "/:dir/(wp-.*)",
  ],
};
