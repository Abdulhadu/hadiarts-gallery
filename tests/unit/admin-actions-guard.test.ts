import { beforeEach, describe, expect, it, vi } from "vitest";

const spies = vi.hoisted(() => ({
  productAdminService: vi.fn(),
  mediaService: vi.fn(),
  adminCatalog: vi.fn(),
  catalogService: vi.fn(),
  cloudinaryConfig: vi.fn(),
  priceService: vi.fn(),
  orderAdminService: vi.fn(),
  shippingService: vi.fn(),
}));

vi.mock("@/auth", () => ({
  requireAdmin: vi.fn(async () => {
    throw new Error("NEXT_REDIRECT /admin/sign-in");
  }),
}));
vi.mock("@/modules/services", () => ({ ...spies, hasDatabase: () => true }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const ID = "11111111-1111-4111-8111-111111111111";

describe("admin painting actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("refuses every exported action without an admin session and touches no service", async () => {
    const actions = await import("@/app/admin/(protected)/paintings/actions");
    const exported = Object.entries(actions).filter(([, value]) => typeof value === "function");
    expect(exported.length).toBeGreaterThanOrEqual(7);
    for (const [name, action] of exported) {
      const call = (action as (...args: unknown[]) => Promise<unknown>)({}, new FormData(), ID, [ID], "alt");
      await expect(call, `${name} must refuse`).rejects.toThrow("NEXT_REDIRECT");
    }
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });

  it("refuses the price list action without an admin session", async () => {
    const actions = await import("@/app/admin/(protected)/prices/actions");
    const exported = Object.entries(actions).filter(([, value]) => typeof value === "function");
    expect(exported.length).toBeGreaterThanOrEqual(1);
    for (const [name, action] of exported) {
      await expect(
        (action as (...a: unknown[]) => Promise<unknown>)({}, new FormData()),
        `${name} must refuse`,
      ).rejects.toThrow("NEXT_REDIRECT");
    }
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });

  it("refuses every order action without an admin session", async () => {
    const actions = await import("@/app/admin/(protected)/orders/actions");
    const exported = Object.entries(actions).filter(([, value]) => typeof value === "function");
    expect(exported.map(([name]) => name).sort()).toEqual(["moveOrder", "sendInvoice"]);
    for (const [name, action] of exported) {
      await expect(
        (action as (...a: unknown[]) => Promise<unknown>)({}, new FormData()),
        `${name} must refuse`,
      ).rejects.toThrow("NEXT_REDIRECT");
    }
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });

  it("refuses the invoice PDF download without an admin session", async () => {
    const { GET } = await import("@/app/admin/(protected)/orders/[id]/invoice/route");
    await expect(GET(new Request("http://x"), { params: Promise.resolve({ id: "x" }) })).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });

  it("refuses every shipping action without an admin session", async () => {
    const actions = await import("@/app/admin/(protected)/shipping/actions");
    const exported = Object.entries(actions).filter(([, value]) => typeof value === "function");
    expect(exported.map(([name]) => name).sort()).toEqual(["addRate", "deleteRate", "deleteZone", "saveZone"]);
    for (const [name, action] of exported) {
      await expect(
        (action as (...a: unknown[]) => Promise<unknown>)({}, new FormData()),
        `${name} must refuse`,
      ).rejects.toThrow("NEXT_REDIRECT");
    }
    for (const spy of Object.values(spies)) expect(spy).not.toHaveBeenCalled();
  });
});
