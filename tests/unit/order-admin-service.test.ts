import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email";
import type {
  InvoiceInput,
  OrderAdminStore,
  OrderDetail,
  OrderListQuery,
  RecordedInvoice,
} from "@/modules/orders/order-admin-types";
import { createOrderAdminService } from "@/modules/orders/order-admin-service";
import type { OrderStatus } from "@/modules/orders/order-status";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const ID = "0b0c1a52-6a3c-4d1e-9a51-2f0f6a8f4e11";

function detail(status: OrderStatus = "new"): OrderDetail {
  return {
    id: ID,
    number: "HA-2026-0003",
    status,
    customerName: "Ayesha Khan",
    email: "ayesha@example.com",
    whatsapp: null,
    country: "GB",
    notes: null,
    selections: { type: "pet", sizeKey: "16x20", figures: 1 },
    quotedCents: null,
    shippingCents: null,
    currency: "USD",
    createdAt: new Date("2026-12-08T10:00:00Z"),
    photos: [],
    history: [],
    invoices: [],
  };
}

class Store implements OrderAdminStore {
  order = detail();
  queries: OrderListQuery[] = [];
  moves: unknown[] = [];
  recorded: InvoiceInput[] = [];
  sent: string[] = [];
  async list(query: OrderListQuery) {
    this.queries.push(query);
    return Array.from({ length: query.limit }, (_, i) => ({
      id: `${i}`,
      number: `HA-${i}`,
      status: "new" as const,
      customerName: "x",
      country: "US",
      typeKey: "pet",
      sizeKey: "16x20",
      sizeText: "16 × 20 in",
      createdAt: new Date(Date.UTC(2026, 0, 30 - i)),
      photoCount: 1,
    }));
  }
  async detail(id: string) {
    return id === ID ? this.order : null;
  }
  async changeStatus(id: string, from: OrderStatus, to: OrderStatus, by: string, note?: string) {
    this.moves.push({ id, from, to, by, note });
    if (id !== ID) return "missing" as const;
    if (from !== this.order.status) return "conflict" as const;
    this.order = { ...this.order, status: to };
    return "ok" as const;
  }
  async recordInvoice(_id: string, input: InvoiceInput): Promise<RecordedInvoice | "conflict"> {
    if (!["new", "quoted"].includes(this.order.status)) return "conflict";
    this.recorded.push(input);
    this.order = {
      ...this.order,
      status: "quoted",
      quotedCents: input.quotedCents,
      shippingCents: input.shippingCents,
    };
    return {
      invoiceNumber: `HA-2026-0003-${this.recorded.length}`,
      amountCents: input.quotedCents + input.shippingCents,
      status: "quoted",
    };
  }
  async markInvoiceSent(number: string) {
    this.sent.push(number);
  }
}

let store: Store;
let emails: EmailMessage[];
const payment = { payoneerEmail: "hadi@payoneer.test" };

function service(options: { payment?: typeof payment | null; send?: (m: EmailMessage) => Promise<void> } = {}) {
  return createOrderAdminService({
    store,
    payment: options.payment === undefined ? payment : options.payment,
    adminEmail: "hadi@example.com",
    send: options.send ?? (async (m) => void emails.push(m)),
    renderPdf: async () => Buffer.from("%PDF-test"),
  });
}

beforeEach(() => {
  store = new Store();
  emails = [];
});

describe("orders in the studio", () => {
  it("pages 25 at a time and hands back a cursor only when there are more", async () => {
    const first = await service().list({});
    expect(first.ok && first.data.orders).toHaveLength(25);
    expect(store.queries[0]).toMatchObject({ limit: 26 });
    const next = first.ok ? first.data.nextCursor : null;
    expect(next).toBeTruthy();
    await service().list({ status: "quoted", cursor: next! });
    expect(store.queries[1]).toMatchObject({ status: "quoted", after: { id: "24" } });
    const bad = await service().list({ status: "sleeping" });
    expect(!bad.ok && bad.error.code).toBe("VALIDATION");
    const garbage = await service().list({ cursor: "not-a-cursor" });
    expect(garbage.ok && garbage.data.orders).toHaveLength(25);
  });

  it("moves an order only along the allowed steps and reports a clash with another tab", async () => {
    const skip = await service().move({ id: ID, from: "new", to: "paid" }, "hadi");
    expect(!skip.ok && skip.error.code).toBe("VALIDATION");
    expect(store.moves).toHaveLength(0);
    store.order = detail("quoted");
    const stale = await service().move({ id: ID, from: "new", to: "quoted" }, "hadi");
    expect(!stale.ok && stale.error.code).toBe("CONFLICT");
    const paid = await service().move({ id: ID, from: "quoted", to: "paid", note: "Payoneer" }, "hadi");
    expect(paid.ok).toBe(true);
    expect(store.moves.at(-1)).toEqual({ id: ID, from: "quoted", to: "paid", by: "hadi", note: "Payoneer" });
    const missing = await service().move(
      { id: "11111111-1111-4111-8111-111111111111", from: "paid", to: "sketch_sent" },
      "hadi",
    );
    expect(!missing.ok && missing.error.code).toBe("NOT_FOUND");
  });

  it("sends the invoice PDF to the buyer, records it and marks it sent", async () => {
    const result = await service().sendInvoice({ id: ID, price: "450", shipping: "65" }, "hadi@example.com");
    expect(result).toEqual({ ok: true, data: { invoiceNumber: "HA-2026-0003-1", sent: true } });
    expect(store.recorded).toEqual([{ quotedCents: 45000, shippingCents: 6500, by: "hadi@example.com" }]);
    expect(emails[0]).toMatchObject({
      to: "ayesha@example.com",
      replyTo: "hadi@example.com",
      subject: "Invoice HA-2026-0003-1 from HadiArts Gallery",
    });
    expect(emails[0]!.attachments).toEqual([{ filename: "HA-2026-0003-1.pdf", content: Buffer.from("%PDF-test") }]);
    expect(emails[0]!.html).toContain("$515");
    expect(store.sent).toEqual(["HA-2026-0003-1"]);
  });

  it("refuses to invoice without payment details, without a price, or after payment", async () => {
    const noPayment = await service({ payment: null }).sendInvoice({ id: ID, price: "450", shipping: "0" }, "h");
    expect(!noPayment.ok && noPayment.error.message).toMatch(/payment details/);
    const zero = await service().sendInvoice({ id: ID, price: "0", shipping: "0" }, "h");
    expect(!zero.ok && zero.error.code).toBe("VALIDATION");
    const bad = await service().sendInvoice({ id: ID, price: "4,50", shipping: "" }, "h");
    expect(!bad.ok && bad.error.code).toBe("VALIDATION");
    store.order = detail("paid");
    const late = await service().sendInvoice({ id: ID, price: "450", shipping: "0" }, "h");
    expect(!late.ok && late.error.code).toBe("CONFLICT");
    expect(store.recorded).toHaveLength(0);
    expect(emails).toHaveLength(0);
  });

  it("keeps the invoice when the email fails and says to send again", async () => {
    const result = await service({ send: async () => Promise.reject(new Error("Resend returned 500")) }).sendInvoice(
      { id: ID, price: "450", shipping: "" },
      "h",
    );
    expect(result).toEqual({ ok: true, data: { invoiceNumber: "HA-2026-0003-1", sent: false } });
    expect(store.recorded).toHaveLength(1);
    expect(store.sent).toEqual([]);
  });

  it("builds the latest invoice PDF for preview, and refuses when none exists", async () => {
    const none = await service().invoicePdf(ID);
    expect(!none.ok && none.error.code).toBe("NOT_FOUND");
    store.order = {
      ...detail("quoted"),
      quotedCents: 45000,
      shippingCents: 0,
      invoices: [{ number: "HA-2026-0003-1", amountCents: 45000, currency: "USD", sentAt: null, paidAt: null }],
    };
    const pdf = await service().invoicePdf(ID);
    expect(pdf.ok && pdf.data.filename).toBe("HA-2026-0003-1.pdf");
  });
});
