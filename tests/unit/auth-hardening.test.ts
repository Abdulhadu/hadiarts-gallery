import { describe, expect, it, vi } from "vitest";

const handlerPost = vi.hoisted(() => vi.fn(async () => new Response("handled")));
vi.mock("@/auth", () => ({ handlers: { GET: vi.fn(), POST: handlerPost } }));

import { authConfig } from "@/auth.config";

type Authorized = (args: { auth: unknown; request: { nextUrl: URL } }) => boolean;
const authorized = authConfig.callbacks.authorized as unknown as Authorized;

function check(path: string): boolean {
  return authorized({ auth: null, request: { nextUrl: new URL(`https://site.test${path}`) } });
}

describe("admin path guard", () => {
  it("lets signed-out visitors reach only the exact sign-in pages", () => {
    expect(check("/admin/sign-in")).toBe(true);
    expect(check("/admin/check-email")).toBe(true);
  });

  it("does not open look-alike paths that only start the same way", () => {
    expect(check("/admin/sign-inside")).toBe(false);
    expect(check("/admin/check-emails/export")).toBe(false);
    expect(check("/admin/orders")).toBe(false);
  });
});

describe("raw sign-in endpoint", () => {
  it("never sends a link from a direct request, and answers the same for every address", async () => {
    const { POST } = await import("@/app/api/auth/[...nextauth]/route");
    const make = (email: string) =>
      new Request("https://site.test/api/auth/signin/resend", {
        method: "POST",
        body: new URLSearchParams({ email }),
      });
    const admin = await POST(make("owner@example.com") as never);
    const other = await POST(make("stranger@example.com") as never);
    expect(handlerPost).not.toHaveBeenCalled();
    expect(admin.status).toBe(303);
    expect(admin.headers.get("location")).toBe("https://site.test/admin/check-email");
    expect(other.status).toBe(admin.status);
    expect(other.headers.get("location")).toBe(admin.headers.get("location"));
  });

  it("passes every other auth request through", async () => {
    const { POST } = await import("@/app/api/auth/[...nextauth]/route");
    const response = await POST(new Request("https://site.test/api/auth/signout", { method: "POST" }) as never);
    expect(await response.text()).toBe("handled");
  });
});
