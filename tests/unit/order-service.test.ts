import { beforeEach, describe, expect, it, vi } from "vitest";
import { signParams } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";
import type { PriceRow } from "@/modules/commission/commission-types";
import type { NewOrder, OrderNotifier, OrderStore, OrderSummary } from "@/modules/commission/order-types";
import { createOrderService } from "@/modules/commission/order-service";
import { createPhotoSession } from "@/modules/commission/photo-session";
import { validOrder } from "../fakes/order-fixture";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const cloudSecret = "cloud-secret";
const sessionSecret = "session-secret";
const now = new Date("2026-12-08T10:00:00Z");

const price: PriceRow = {
  sizeKey: "16x20",
  label: "16 × 20 in",
  widthCm: 41,
  heightCm: 51,
  basePriceCents: 30000,
  extraFigureCents: 8000,
  backgroundChangeCents: 4000,
  rushCents: 6000,
  isActive: true,
};

class Store implements OrderStore {
  saved: NewOrder[] = [];
  async createCommission(order: NewOrder) {
    const existing = this.saved.findIndex((o) => o.idempotencyKey === order.idempotencyKey);
    if (existing >= 0) return { id: `id-${existing}`, number: `HA-2026-000${existing + 1}`, created: false };
    this.saved.push(order);
    return { id: `id-${this.saved.length - 1}`, number: `HA-2026-000${this.saved.length}`, created: true };
  }
}

let store: Store;
let sent: OrderSummary[];
let notifier: OrderNotifier;
let session: ReturnType<typeof createPhotoSession>;

function upload(n: number, folder = session.folder, secret = cloudSecret) {
  const publicId = `${folder}/photo-${n}`;
  return {
    publicId,
    version: 7,
    signature: signParams({ public_id: publicId, version: 7 }, secret),
    width: 900,
    height: 1200,
  };
}

function service(rows: PriceRow[] = [price]) {
  return createOrderService({
    store,
    prices: { list: async () => rows, update: async () => true },
    notifier,
    cloudinarySecret: cloudSecret,
    sessionSecret,
    now: () => now,
  });
}

function order(overrides: Record<string, unknown> = {}) {
  return { ...validOrder, photoSession: session.token, photos: [upload(1), upload(2)], ...overrides };
}

beforeEach(() => {
  vi.clearAllMocks();
  store = new Store();
  sent = [];
  notifier = { orderReceived: vi.fn(async (summary: OrderSummary) => void sent.push(summary)) };
  session = createPhotoSession(sessionSecret, now);
});

describe("placing a commission order", () => {
  it("saves the order with its photos and price estimate, then emails once", async () => {
    const result = await service().place(order({ figures: 2, background: true }));
    expect(result).toEqual({ ok: true, data: { number: "HA-2026-0001" } });
    expect(store.saved[0]).toMatchObject({
      customerName: "Ayesha Khan",
      email: "ayesha@example.com",
      whatsapp: "447700900123",
      country: "GB",
      notes: "Max, golden retriever",
      photos: [
        { cloudinaryId: `${session.folder}/photo-1`, width: 900, height: 1200 },
        { cloudinaryId: `${session.folder}/photo-2`, width: 900, height: 1200 },
      ],
      selections: { type: "pet", sizeKey: "16x20", figures: 2, background: true, rush: false, estimateCents: 42000 },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ number: "HA-2026-0001", typeLabel: "Pet portrait", totalCents: 42000 });
  });

  it("returns the same order for a repeated submit and does not email again", async () => {
    const first = await service().place(order());
    const second = await service().place(order());
    expect(first.ok && second.ok && first.data.number === second.data.number).toBe(true);
    expect(store.saved).toHaveLength(1);
    expect(sent).toHaveLength(1);
  });

  it("refuses an expired or forged photo session", async () => {
    const result = await service().place(order({ photoSession: `${session.token}x` }));
    expect(!result.ok && result.error.code).toBe("VALIDATION");
    expect(store.saved).toHaveLength(0);
  });

  it("refuses photos from another session, a forged upload, or a painting photo", async () => {
    const other = createPhotoSession(sessionSecret, now);
    for (const photos of [
      [upload(1, other.folder)],
      [upload(1, session.folder, "wrong")],
      [upload(1, "hadiarts/paintings")],
    ]) {
      const result = await service().place(order({ photos }));
      expect(!result.ok && result.error.code).toBe("VALIDATION");
    }
    expect(store.saved).toHaveLength(0);
  });

  it("prices a custom size from the size table and keeps its inches", async () => {
    const small: PriceRow = { ...price, sizeKey: "12x16", label: "12 × 16 in", basePriceCents: 10000 };
    const result = await service([small, price]).place(
      order({ sizeKey: "custom", customWidthIn: 14, customHeightIn: 18 }),
    );
    expect(result.ok).toBe(true);
    expect(store.saved[0]!.selections).toMatchObject({
      sizeKey: "custom",
      customWidthIn: 14,
      customHeightIn: 18,
      estimateCents: 30000,
    });
    expect(sent[0]).toMatchObject({ sizeLabel: "14 × 18 in (custom)", totalCents: 30000 });
  });

  it("leaves a very large custom size for Hadi to price", async () => {
    await service().place(order({ sizeKey: "custom", customWidthIn: 40, customHeightIn: 60 }));
    expect(store.saved[0]!.selections.estimateCents).toBeNull();
  });

  it("refuses a size that is switched off", async () => {
    const result = await service([{ ...price, isActive: false }]).place(order());
    expect(!result.ok && result.error.message).toMatch(/size/i);
  });

  it("keeps an unpriced estimate empty so Hadi confirms the price", async () => {
    await service([{ ...price, basePriceCents: null }]).place(order());
    expect(store.saved[0]!.selections.estimateCents).toBeNull();
  });

  it("still places the order when the email fails, and logs no customer data", async () => {
    notifier.orderReceived = vi.fn(async () => {
      throw new Error("Resend said no to ayesha@example.com");
    });
    const result = await service().place(order());
    expect(result.ok).toBe(true);
    expect(store.saved).toHaveLength(1);
    const logged = JSON.stringify(vi.mocked(logger.error).mock.calls);
    expect(logged).toContain("HA-2026-0001");
    expect(logged).not.toContain("ayesha");
  });
});
