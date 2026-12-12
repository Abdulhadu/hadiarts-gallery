import { render } from "@react-email/render";
import { createElement } from "react";
import { z } from "@/lib/zod";
import type { EmailMessage } from "@/lib/email";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { parsePrice } from "@/lib/money";
import { InvoiceEmail } from "./emails/invoice-email";
import { invoiceData, type InvoiceData, type PaymentDetails } from "./invoice";
import type { OrderAdminStore, OrderCursor, OrderDetail, OrderListItem } from "./order-admin-types";
import { canMove, ORDER_STATUSES } from "./order-status";

const PAGE = 25;
const MAX_CENTS = 10_000_000;

type Deps = {
  store: OrderAdminStore;
  payment: PaymentDetails | null;
  adminEmail: string;
  send: (message: EmailMessage) => Promise<void>;
  renderPdf: (data: InvoiceData) => Promise<Buffer>;
  now?: () => Date;
};

const listInput = z.object({ status: z.enum(ORDER_STATUSES).optional(), cursor: z.string().max(200).optional() });
const moveInput = z.object({
  id: z.uuid(),
  from: z.enum(ORDER_STATUSES),
  to: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).optional(),
});
const invoiceInput = z.object({ id: z.uuid(), price: z.string().max(20), shipping: z.string().max(20) });
const cents = (min: number) => z.number().int().min(min).max(MAX_CENTS);

function encodeCursor(item: OrderListItem): string {
  return Buffer.from(JSON.stringify({ t: item.createdAt.toISOString(), id: item.id })).toString("base64url");
}

function decodeCursor(raw: string | undefined): OrderCursor | undefined {
  if (!raw) return undefined;
  try {
    const { t, id } = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as { t?: unknown; id?: unknown };
    const createdAt = new Date(String(t));
    if (typeof id !== "string" || Number.isNaN(createdAt.getTime())) return undefined;
    return { createdAt, id };
  } catch {
    return undefined;
  }
}

function invoiceFor(order: OrderDetail, number: string, payment: PaymentDetails, issuedOn: Date): InvoiceData {
  return invoiceData(
    { ...order, quotedCents: order.quotedCents ?? 0, shippingCents: order.shippingCents ?? 0 },
    { number, issuedOn },
    payment,
  );
}

export function createOrderAdminService(deps: Deps) {
  const now = deps.now ?? (() => new Date());

  async function found(id: string): Promise<OrderDetail> {
    const order = z.uuid().safeParse(id).success ? await deps.store.detail(id) : null;
    if (!order) throw new AppError("NOT_FOUND", "Order not found");
    return order;
  }

  return {
    list(raw: unknown): Promise<Result<{ orders: OrderListItem[]; nextCursor: string | null }>> {
      return withErrorHandling("orders.list", async () => {
        const parsed = listInput.safeParse(raw);
        if (!parsed.success) throw new AppError("VALIDATION", "Unknown status filter", parsed.error.issues);
        const rows = await deps.store.list({
          ...(parsed.data.status ? { status: parsed.data.status } : {}),
          ...(decodeCursor(parsed.data.cursor) ? { after: decodeCursor(parsed.data.cursor)! } : {}),
          limit: PAGE + 1,
        });
        const orders = rows.slice(0, PAGE);
        return { orders, nextCursor: rows.length > PAGE ? encodeCursor(orders.at(-1)!) : null };
      });
    },

    detail(id: string): Promise<Result<OrderDetail>> {
      return withErrorHandling("orders.detail", () => found(id));
    },

    move(raw: unknown, by: string): Promise<Result<true>> {
      return withErrorHandling("orders.move", async () => {
        const parsed = moveInput.safeParse(raw);
        if (!parsed.success) throw new AppError("VALIDATION", "Choose a status", parsed.error.issues);
        const { id, from, to, note } = parsed.data;
        if (!canMove(from, to)) throw new AppError("VALIDATION", "That status change is not allowed");
        const result = await deps.store.changeStatus(id, from, to, by, note || undefined);
        if (result === "missing") throw new AppError("NOT_FOUND", "Order not found");
        if (result === "conflict") {
          throw new AppError("CONFLICT", "This order was changed in another window. Reload to see its status.");
        }
        return true as const;
      });
    },

    sendInvoice(raw: unknown, by: string): Promise<Result<{ invoiceNumber: string; sent: boolean }>> {
      return withErrorHandling("orders.sendInvoice", async () => {
        if (!deps.payment) {
          throw new AppError(
            "VALIDATION",
            "Add your payment details to .env.local (INVOICE_…) before sending invoices.",
          );
        }
        const parsed = invoiceInput.safeParse(raw);
        if (!parsed.success) throw new AppError("VALIDATION", "Enter the price and shipping", parsed.error.issues);
        const price = cents(1).safeParse(parsePrice(parsed.data.price));
        const shipping = cents(0).safeParse(parsePrice(parsed.data.shipping) ?? 0);
        if (!price.success || !shipping.success) {
          throw new AppError("VALIDATION", "Enter amounts like 450 or 1,250.50; the price must be above 0.");
        }
        const order = await found(parsed.data.id);
        const recorded = await deps.store.recordInvoice(order.id, {
          quotedCents: price.data,
          shippingCents: shipping.data,
          by,
        });
        if (recorded === "missing") throw new AppError("NOT_FOUND", "Order not found");
        if (recorded === "conflict")
          throw new AppError("CONFLICT", "Invoices can be sent only for New or Quoted orders.");
        const data = invoiceFor(
          { ...order, quotedCents: price.data, shippingCents: shipping.data },
          recorded.invoiceNumber,
          deps.payment,
          now(),
        );
        try {
          const pdf = await deps.renderPdf(data);
          const html = await render(
            createElement(InvoiceEmail, {
              name: order.customerName,
              invoiceNumber: recorded.invoiceNumber,
              total: data.total,
              methods: data.payment.map((m) => m.title),
            }),
          );
          await deps.send({
            to: order.email,
            replyTo: deps.adminEmail,
            subject: `Invoice ${recorded.invoiceNumber} from HadiArts Gallery`,
            html,
            text: `Your invoice ${recorded.invoiceNumber} for ${data.total} is attached. Please write ${recorded.invoiceNumber} as the payment reference.`,
            attachments: [{ filename: `${recorded.invoiceNumber}.pdf`, content: pdf }],
          });
          await deps.store.markInvoiceSent(recorded.invoiceNumber);
          return { invoiceNumber: recorded.invoiceNumber, sent: true };
        } catch (error) {
          logger.error(
            {
              operation: "orders.sendInvoice.email",
              invoice: recorded.invoiceNumber,
              err: error instanceof Error ? error.name : "Error",
            },
            "Invoice saved but the email was not sent",
          );
          return { invoiceNumber: recorded.invoiceNumber, sent: false };
        }
      });
    },

    invoicePdf(id: string): Promise<Result<{ filename: string; pdf: Buffer }>> {
      return withErrorHandling("orders.invoicePdf", async () => {
        if (!deps.payment) throw new AppError("NOT_FOUND", "No payment details set");
        const order = await found(id);
        const latest = order.invoices.at(-1);
        if (!latest) throw new AppError("NOT_FOUND", "No invoice yet");
        const pdf = await deps.renderPdf(invoiceFor(order, latest.number, deps.payment, now()));
        return { filename: `${latest.number}.pdf`, pdf };
      });
    },
  };
}
