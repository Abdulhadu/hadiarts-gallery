import { sizeText } from "@/modules/commission/custom-size";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { COMMISSION_TYPES } from "@/modules/commission/commission-types";

export type PaymentDetails = {
  payoneerEmail?: string;
  bank?: { name: string; accountTitle: string; iban: string; swift?: string };
};

export type InvoiceOrder = {
  number: string;
  customerName: string;
  email: string;
  country: string;
  currency: string;
  quotedCents: number;
  shippingCents: number;
  selections: Record<string, unknown>;
};

export type InvoiceData = {
  number: string;
  issuedOn: string;
  billTo: string[];
  lines: { label: string; amount: string }[];
  total: string;
  payment: { title: string; lines: string[] }[];
  reference: string;
};

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function paymentFromEnv(env: Record<string, string | undefined>): PaymentDetails | null {
  const payoneerEmail = clean(env.INVOICE_PAYONEER_EMAIL);
  const [name, accountTitle, iban] = [env.INVOICE_BANK_NAME, env.INVOICE_BANK_ACCOUNT_TITLE, env.INVOICE_BANK_IBAN].map(
    clean,
  );
  const swift = clean(env.INVOICE_BANK_SWIFT);
  const bank = name && accountTitle && iban ? { name, accountTitle, iban, ...(swift ? { swift } : {}) } : undefined;
  if (!payoneerEmail && !bank) return null;
  return { ...(payoneerEmail ? { payoneerEmail } : {}), ...(bank ? { bank } : {}) };
}

export function orderSubject(selections: Record<string, unknown>): string {
  const s = selections;
  const type = COMMISSION_TYPES.find((t) => t.key === s.type)?.label ?? "Painting";
  const text = sizeText(s);
  const size = text ? `, ${text}` : "";
  const figures = typeof s.figures === "number" && s.figures > 1 ? `, ${s.figures} figures` : "";
  return `${type}${size}${figures}`;
}

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function invoiceData(
  order: InvoiceOrder,
  invoice: { number: string; issuedOn: Date },
  payment: PaymentDetails,
): InvoiceData {
  const money = (cents: number) => formatMoney(cents, order.currency);
  const methods: InvoiceData["payment"] = [];
  if (payment.payoneerEmail) methods.push({ title: "Payoneer", lines: [`Send to: ${payment.payoneerEmail}`] });
  if (payment.bank) {
    const b = payment.bank;
    methods.push({
      title: "Bank transfer",
      lines: [
        `Bank: ${b.name}`,
        `Account title: ${b.accountTitle}`,
        `IBAN: ${b.iban}`,
        ...(b.swift ? [`SWIFT: ${b.swift}`] : []),
      ],
    });
  }
  return {
    number: invoice.number,
    issuedOn: DATE.format(invoice.issuedOn),
    billTo: [order.customerName, order.email, countryName(order.country)],
    lines: [
      { label: `${orderSubject(order.selections)} (order ${order.number})`, amount: money(order.quotedCents) },
      {
        label: `Shipping by DHL Express to ${countryName(order.country)}`,
        amount: order.shippingCents > 0 ? money(order.shippingCents) : "Included",
      },
    ],
    total: money(order.quotedCents + order.shippingCents),
    payment: methods,
    reference: `Please write ${invoice.number} as the payment reference.`,
  };
}

export async function renderInvoicePdf(data: InvoiceData): Promise<Buffer> {
  const [{ renderToBuffer }, { InvoiceDocument }, { createElement }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./invoice-document"),
    import("react"),
  ]);
  return renderToBuffer(createElement(InvoiceDocument, { data }) as Parameters<typeof renderToBuffer>[0]);
}
