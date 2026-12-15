import type { QuoteLine } from "./pricing";

export type OrderSelections = {
  type: string;
  sizeKey: string;
  customWidthIn?: number;
  customHeightIn?: number;
  figures: number;
  background: boolean;
  rush: boolean;
  estimateCents: number | null;
};

export type NewOrder = {
  idempotencyKey: string;
  customerName: string;
  email: string;
  whatsapp: string | null;
  country: string;
  notes: string | null;
  selections: OrderSelections;
  photos: { cloudinaryId: string; width: number; height: number }[];
};

export type SavedOrder = { id: string; number: string; created: boolean };

export interface OrderStore {
  createCommission(order: NewOrder): Promise<SavedOrder>;
}

export type OrderSummary = {
  number: string;
  typeLabel: string;
  sizeLabel: string;
  lines: QuoteLine[];
  totalCents: number | null;
  notes: string | null;
  name: string;
  email: string;
  whatsapp: string | null;
  country: string;
  photoIds: string[];
};

export interface OrderNotifier {
  orderReceived(summary: OrderSummary): Promise<void>;
}
