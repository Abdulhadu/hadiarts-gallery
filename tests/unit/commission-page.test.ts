import { describe, expect, it, vi } from "vitest";

const listActive = vi.hoisted(() => vi.fn());
const hasDatabase = vi.hoisted(() => vi.fn(() => true));

vi.mock("@/modules/services", () => ({ hasDatabase, priceService: () => ({ listActive }) }));
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site-key" } }));

describe("commission page data", () => {
  it("fails loudly when the database errors, so a cached page is kept instead of an empty form", async () => {
    const { loadPrices } = await import("@/app/(site)/commission/load-prices");
    listActive.mockResolvedValueOnce({ ok: false, error: { code: "INTERNAL" } });
    await expect(loadPrices()).rejects.toThrow("price list");
  });

  it("returns the switched-on sizes, and nothing when no database is set up", async () => {
    const { loadPrices } = await import("@/app/(site)/commission/load-prices");
    listActive.mockResolvedValueOnce({ ok: true, data: [{ sizeKey: "12x16" }] });
    expect(await loadPrices()).toEqual([{ sizeKey: "12x16" }]);
    hasDatabase.mockReturnValueOnce(false);
    expect(await loadPrices()).toEqual([]);
  });
});
