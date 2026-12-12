import type { NextRequest } from "next/server";
import { handlers } from "@/auth";

export const { GET } = handlers;

export async function POST(request: NextRequest): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname.endsWith("/signin/resend")) {
    return Response.redirect(new URL("/admin/check-email", url.origin), 303);
  }
  return handlers.POST(request);
}
