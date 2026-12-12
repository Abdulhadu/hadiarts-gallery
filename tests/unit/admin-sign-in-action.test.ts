import { beforeEach, describe, expect, it, vi } from "vitest";

const allow = vi.hoisted(() => vi.fn<(scope: string, id: string) => Promise<boolean>>());
const signIn = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() =>
  vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
);

vi.mock("@/modules/security/request-guard", () => ({ allowRequest: allow, requestIp: async () => "203.0.113.9" }));
vi.mock("@/auth", () => ({ signIn }));
vi.mock("next/navigation", () => ({ redirect }));

function form(email: string) {
  const data = new FormData();
  data.set("email", email);
  return data;
}

describe("admin sign-in action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_EMAIL = "owner@example.com";
  });

  it("refuses to send another link once the limit is reached", async () => {
    const { requestSignInLink } = await import("@/app/admin/sign-in/actions");
    allow.mockResolvedValue(false);
    expect(await requestSignInLink({}, form("owner@example.com"))).toEqual({
      error: expect.stringMatching(/too many/i),
    });
    expect(signIn).not.toHaveBeenCalled();
  });

  it("sends the link to the owner while under the limit", async () => {
    const { requestSignInLink } = await import("@/app/admin/sign-in/actions");
    allow.mockResolvedValue(true);
    await requestSignInLink({}, form("owner@example.com"));
    expect(signIn).toHaveBeenCalledWith("resend", { email: "owner@example.com", redirectTo: "/admin" });
    expect(allow).toHaveBeenCalledWith("signin", "owner@example.com");
  });

  it("sends nothing for other addresses and does not reveal whether they exist", async () => {
    const { requestSignInLink } = await import("@/app/admin/sign-in/actions");
    allow.mockResolvedValue(true);
    await expect(requestSignInLink({}, form("stranger@example.com"))).rejects.toThrow("redirect:/admin/check-email");
    expect(signIn).not.toHaveBeenCalled();
  });
});
