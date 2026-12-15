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
        title: "Bank transfer in Pakistan (PKR)",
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

  it("adds a US bank transfer for buyers abroad, between Payoneer and the Pakistan bank", () => {
    const us = {
      accountName: "Abdul Hadi",
      accountNumber: "000111222333",
      routingNumber: "011000015",
      accountType: "Checking",
      bankName: "Test US Bank",
      bankAddress: "1 Test Street, Testville, NJ 00000",
    };
    const data = invoiceData(order, { number: "X-3", issuedOn: new Date() }, { ...payment, usBank: us });
    expect(data.payment.map((m) => m.title)).toEqual([
      "Payoneer",
      "US bank transfer (ACH, USD)",
      "Bank transfer in Pakistan (PKR)",
    ]);
    expect(data.payment[1]!.lines).toEqual([
      "Account name: Abdul Hadi",
      "Account number: 000111222333",
      "Routing number (ACH): 011000015",
      "Account type: Checking",
      "Bank: Test US Bank, 1 Test Street, Testville, NJ 00000",
    ]);
  });

  it("reads the US bank only when name, account and routing numbers are all set", () => {
    const base = {
      INVOICE_US_ACCOUNT_NAME: "Abdul Hadi",
      INVOICE_US_ACCOUNT_NUMBER: "000111222333",
      INVOICE_US_ROUTING_NUMBER: "011000015",
      INVOICE_US_BANK_NAME: "Test US Bank",
    };
    expect(paymentFromEnv({ INVOICE_US_ACCOUNT_NUMBER: "000111222333" })).toBeNull();
    expect(paymentFromEnv(base)).toEqual({
      usBank: {
        accountName: "Abdul Hadi",
        accountNumber: "000111222333",
        routingNumber: "011000015",
        bankName: "Test US Bank",
      },
    });
    const full = paymentFromEnv({ ...base, INVOICE_US_ACCOUNT_TYPE: "Checking", INVOICE_US_BANK_ADDRESS: "Somewhere" });
    expect(full?.usBank).toMatchObject({ accountType: "Checking", bankAddress: "Somewhere" });
  });

  it("renders a one-page PDF even with long notes-like text in the name", async () => {
    const data = invoiceData(
      { ...order, customerName: "A".repeat(120) },
      { number: "HA-1", issuedOn: new Date() },
      {
        ...payment,
        usBank: {
          accountName: "Abdul Hadi",
          accountNumber: "000111222333",
          routingNumber: "011000015",
          accountType: "Checking (Current)",
          bankName: "Test US Bank",
          bankAddress: "885 Test Road, Testville, NJ 00000",
        },
      },
    );
    const pdf = await renderInvoicePdf(data);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(1);
  }, 20_000);
});
