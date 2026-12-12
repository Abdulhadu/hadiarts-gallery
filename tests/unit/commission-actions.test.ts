import { beforeEach, describe, expect, it, vi } from "vitest";

const verify = vi.hoisted(() => vi.fn<(token: string, secret: string) => Promise<boolean>>());
const place = vi.hoisted(() => vi.fn());
const allow = vi.hoisted(() => vi.fn(async () => true));

vi.mock("@/modules/security/request-guard", () => ({ allowRequest: allow, requestIp: async () => "203.0.113.9" }));
vi.mock("@/lib/turnstile", () => ({ verifyTurnstile: verify }));
vi.mock("@/modules/services", () => ({
  cloudinaryConfig: () => ({ cloudName: "demo", apiKey: "k", apiSecret: "s" }),
  orderService: () => ({ place }),
  photoSessionSecret: () => "session-secret",
  turnstileSecret: () => "turnstile-secret",
}));

describe("commission actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("hands out a private upload permit only after Turnstile passes", async () => {
    const { startPhotoSession } = await import("@/app/(site)/commission/actions");
    verify.mockResolvedValueOnce(false);
    expect(await startPhotoSession("bad")).toEqual({ ok: false, error: expect.stringMatching(/check/i) });
    verify.mockResolvedValueOnce(true);
    const started = await startPhotoSession("good");
    expect(started.ok).toBe(true);
    if (started.ok) {
      expect(started.upload.folder).toMatch(/^hadiarts\/orders\/[0-9a-f-]{36}$/);
      expect(started.upload.type).toBe("authenticated");
      expect(started.token.split(".")).toHaveLength(2);
    }
  });

  it("stops handing out upload permits to one visitor after too many tries", async () => {
    const { startPhotoSession } = await import("@/app/(site)/commission/actions");
    allow.mockResolvedValueOnce(false);
    expect(await startPhotoSession("good")).toEqual({ ok: false, error: expect.stringMatching(/too many/i) });
    expect(verify).not.toHaveBeenCalled();
    expect(allow).toHaveBeenCalledWith("photo", "203.0.113.9");
  });

  it("refreshes an upload permit only for a valid session", async () => {
    const { refreshUploadPermit, startPhotoSession } = await import("@/app/(site)/commission/actions");
    verify.mockResolvedValueOnce(true);
    const started = await startPhotoSession("good");
    if (!started.ok) throw new Error("setup");
    expect((await refreshUploadPermit(started.token)).ok).toBe(true);
    expect((await refreshUploadPermit(`${started.token}x`)).ok).toBe(false);
  });

  it("stops one visitor from placing many orders in a row", async () => {
    const { placeOrder } = await import("@/app/(site)/commission/actions");
    allow.mockResolvedValueOnce(false);
    expect(await placeOrder({})).toEqual({ ok: false, error: expect.stringMatching(/too many/i) });
    expect(place).not.toHaveBeenCalled();
    expect(allow).toHaveBeenCalledWith("order", "203.0.113.9");
  });

  it("passes the order to the service and returns only the number or the message", async () => {
    const { placeOrder } = await import("@/app/(site)/commission/actions");
    place.mockResolvedValueOnce({ ok: true, data: { number: "HA-2026-0001" } });
    expect(await placeOrder({ any: 1 })).toEqual({ ok: true, number: "HA-2026-0001" });
    place.mockResolvedValueOnce({
      ok: false,
      error: { code: "VALIDATION", message: "Fix it", details: [{ path: ["email"], message: "Enter a valid email" }] },
    });
    expect(await placeOrder({})).toEqual({ ok: false, error: "Fix it", fields: { email: "Enter a valid email" } });
  });
});
