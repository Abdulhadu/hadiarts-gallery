import { describe, expect, it } from "vitest";
import { invoiceData, paymentFromEnv, renderInvoicePdf } from "@/modules/orders/invoice";

const order = {
  number: "HA-2026-0007",
  customerName: "Ayesha <b>Khan</b>",
  email: "ayesha@example.com",
  country: "GB",
  currency: "USD",
  quotedCents: 45000,
  shippingCents: 6500,
  selections: { type: "pet", sizeKey: "16x20", figures: 2 },
};

const payment = {
  payoneerEmail: "hadi@payoneer.test",
  bank: { name: "Test Bank", accountTitle: "Abdul Hadi", iban: "PK00TEST0000000000000000", swift: "TESTPKKA" },
};

describe("invoice", () => {
  it("lists the painting and DHL shipping and adds them up", () => {
    const data = invoiceData(order, { number: "HA-2026-0007-1", issuedOn: new Date("2026-12-08T10:00:00Z") }, payment);
    expect(data.lines).toEqual([
      { label: "Pet portrait, 16 × 20 in, 2 figures (order HA-2026-0007)", amount: "$450" },
      { label: "Shipping by DHL Express to United Kingdom", amount: "$65" },
    ]);
    expect(data.total).toBe("$515");
    expect(data.issuedOn).toBe("8 December 2026");
    expect(data.billTo).toEqual(["Ayesha <b>Khan</b>", "ayesha@example.com", "United Kingdom"]);
  });

  it("names a custom size with its inches", () => {
    const custom = { ...order, selections: { type: "pet", sizeKey: "custom", customWidthIn: 24, customHeightIn: 30 } };
    const data = invoiceData(custom, { number: "X-2", issuedOn: new Date() }, payment);
    expect(data.lines[0]!.label).toBe("Pet portrait, 24 × 30 in (custom) (order HA-2026-0007)");
  });

  it("prints every configured payment method and says included when shipping is free", () => {
    const data = invoiceData({ ...order, shippingCents: 0 }, { number: "X-1", issuedOn: new Date() }, payment);
    expect(data.lines[1]).toEqual({ label: "Shipping by DHL Express to United Kingdom", amount: "Included" });
    expect(data.payment).toEqual([
      { title: "Payoneer", lines: ["Send to: hadi@payoneer.test"] },
      {
        title: "Bank transfer",
        lines: ["Bank: Test Bank", "Account title: Abdul Hadi", "IBAN: PK00TEST0000000000000000", "SWIFT: TESTPKKA"],
      },
    ]);
    expect(data.reference).toBe("Please write X-1 as the payment reference.");
  });

  it("reads payment details from settings and needs at least one complete method", () => {
    expect(paymentFromEnv({})).toBeNull();
    expect(paymentFromEnv({ INVOICE_BANK_NAME: "Only a name" })).toBeNull();
    expect(paymentFromEnv({ INVOICE_PAYONEER_EMAIL: "p@x.co" })).toEqual({ payoneerEmail: "p@x.co" });
    expect(
      paymentFromEnv({ INVOICE_BANK_NAME: "B", INVOICE_BANK_ACCOUNT_TITLE: "T", INVOICE_BANK_IBAN: "PK00" }),
    ).toEqual({ bank: { name: "B", accountTitle: "T", iban: "PK00" } });
  });

  it("renders a one-page PDF even with long notes-like text in the name", async () => {
    const data = invoiceData(
      { ...order, customerName: "A".repeat(120) },
      { number: "HA-1", issuedOn: new Date() },
      payment,
    );
    const pdf = await renderInvoicePdf(data);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(1);
  }, 20_000);
});
