import type { OrderStatus } from "./order-status";

export type OrderCursor = { createdAt: Date; id: string };

export type OrderListQuery = { status?: OrderStatus; after?: OrderCursor; limit: number };

export type OrderListItem = {
  id: string;
  number: string;
  status: OrderStatus;
  customerName: string;
  country: string;
  typeKey: string | null;
  sizeKey: string | null;
  sizeText: string | null;
  createdAt: Date;
  photoCount: number;
};

export type OrderInvoice = {
  number: string;
  amountCents: number;
  currency: string;
  sentAt: Date | null;
  paidAt: Date | null;
};

export type OrderHistoryEntry = {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedBy: string;
  changedAt: Date;
  note: string | null;
};

export type OrderDetail = {
  id: string;
  number: string;
  status: OrderStatus;
  customerName: string;
  email: string;
  whatsapp: string | null;
  country: string;
  notes: string | null;
  selections: Record<string, unknown>;
  quotedCents: number | null;
  shippingCents: number | null;
  currency: string;
  createdAt: Date;
  photos: { cloudinaryId: string; width: number; height: number }[];
  history: OrderHistoryEntry[];
  invoices: OrderInvoice[];
};

export type StatusChange = "ok" | "conflict" | "missing";

export type RecordedInvoice = { invoiceNumber: string; amountCents: number; status: OrderStatus };

export type InvoiceInput = { quotedCents: number; shippingCents: number; by: string };

export interface OrderAdminStore {
  list(query: OrderListQuery): Promise<OrderListItem[]>;
  detail(id: string): Promise<OrderDetail | null>;
  changeStatus(id: string, from: OrderStatus, to: OrderStatus, by: string, note?: string): Promise<StatusChange>;
  recordInvoice(id: string, input: InvoiceInput): Promise<RecordedInvoice | "conflict" | "missing">;
  markInvoiceSent(invoiceNumber: string): Promise<void>;
}
