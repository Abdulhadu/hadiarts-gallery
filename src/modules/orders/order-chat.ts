import { formatMoney } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import { orderSubject } from "./invoice";

type ChatOrder = {
  number: string;
  customerName: string;
  whatsapp: string | null;
  selections: Record<string, unknown>;
  quotedCents: number | null;
  shippingCents: number | null;
  currency: string;
};

function priceLine(order: ChatOrder): string | null {
  const money = (cents: number) => formatMoney(cents, order.currency);
  if (order.quotedCents !== null) {
    const shipping = order.shippingCents ?? 0;
    return `Price: ${money(order.quotedCents)} + shipping ${money(shipping)} = ${money(order.quotedCents + shipping)}`;
  }
  const estimate = order.selections.estimateCents;
  return typeof estimate === "number" ? `Estimate: ${money(estimate)}` : null;
}

export function orderChatLink(order: ChatOrder): string | null {
  if (!order.whatsapp) return null;
  const lines = [
    `Hello ${order.customerName}, this is Hadi from HadiArts Gallery about your order ${order.number}.`,
    "",
    orderSubject(order.selections),
    priceLine(order),
  ].filter((line): line is string => line !== null);
  return whatsappLink(order.whatsapp, lines.join("\n"));
}
