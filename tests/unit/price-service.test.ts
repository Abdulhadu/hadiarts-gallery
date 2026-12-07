import { describe, expect, it, vi } from "vitest";
import { createPriceService, priceFromForm } from "@/modules/commission/price-service";
import type { PriceRow, PriceStore, PriceUpdate } from "@/modules/commission/commission-types";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

function row(sizeKey: string, basePriceCents: number | null, isActive = true): PriceRow {
  return {
    sizeKey,
    label: sizeKey,
    widthCm: 30,
    heightCm: 40,
    basePriceCents,
    extraFigureCents: 0,
    backgroundChangeCents: 0,
    rushCents: 0,
    isActive,
  };
}

class FakeStore implements PriceStore {
  updates: { sizeKey: string; update: PriceUpdate }[] = [];
  constructor(public rows: PriceRow[]) {}
  async list() {
    return this.rows;
  }
  async update(sizeKey: string, update: PriceUpdate) {
    this.updates.push({ sizeKey, update });
    return this.rows.some((r) => r.sizeKey === sizeKey);
  }
}

function form(values: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

describe("price list", () => {
  it("lists only switched-on sizes for the public form", async () => {
    const service = createPriceService(new FakeStore([row("12x16", 20000), row("16x20", null, false)]));
    const result = await service.listActive();
    expect(result.ok && result.data.map((r) => r.sizeKey)).toEqual(["12x16"]);
  });

  it("reads dollars from the form: empty base price means not priced yet, empty extras mean free", () => {
    expect(
      priceFromForm(
        form({ sizeKey: "16x20", base: "", extraFigure: "", background: "40", rush: "60.50", isActive: "on" }),
      ),
    ).toEqual({
      sizeKey: "16x20",
      basePriceCents: null,
      extraFigureCents: 0,
      backgroundChangeCents: 4000,
      rushCents: 6050,
      isActive: true,
    });
  });

  it("saves a valid price and refuses a bad amount or unknown size", async () => {
    const store = new FakeStore([row("16x20", null)]);
    const service = createPriceService(store);
    const ok = await service.save(priceFromForm(form({ sizeKey: "16x20", base: "1,250", extraFigure: "80" })));
    expect(ok.ok).toBe(true);
    expect(store.updates[0]).toEqual({
      sizeKey: "16x20",
      update: {
        basePriceCents: 125000,
        extraFigureCents: 8000,
        backgroundChangeCents: 0,
        rushCents: 0,
        isActive: false,
      },
    });
    const bad = await service.save(priceFromForm(form({ sizeKey: "16x20", base: "12,50" })));
    expect(!bad.ok && bad.error.code).toBe("VALIDATION");
    const unknown = await service.save(priceFromForm(form({ sizeKey: "99x99", base: "10" })));
    expect(!unknown.ok && unknown.error.code).toBe("VALIDATION");
    expect(store.updates).toHaveLength(1);
  });

  it("reports a size missing from the database as not found", async () => {
    const service = createPriceService(new FakeStore([]));
    const result = await service.save(priceFromForm(form({ sizeKey: "16x20", base: "10" })));
    expect(!result.ok && result.error.code).toBe("NOT_FOUND");
  });
});
