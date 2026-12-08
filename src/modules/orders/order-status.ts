export const ORDER_STATUSES = [
  "new",
  "quoted",
  "paid",
  "sketch_sent",
  "painting",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const LABELS: Record<OrderStatus, string> = {
  new: "New",
  quoted: "Quoted",
  paid: "Paid",
  sketch_sent: "Sketch sent",
  painting: "Painting",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const FLOW: OrderStatus[] = ["new", "quoted", "paid", "sketch_sent", "painting", "shipped", "delivered"];
const FINAL: OrderStatus[] = ["delivered", "cancelled"];

export function statusLabel(status: OrderStatus): string {
  return LABELS[status];
}

export function allowedMoves(status: OrderStatus): OrderStatus[] {
  if (FINAL.includes(status)) return [];
  const at = FLOW.indexOf(status);
  const moves: OrderStatus[] = [];
  if (FLOW[at + 1]) moves.push(FLOW[at + 1]!);
  if (at > 0) moves.push(FLOW[at - 1]!);
  moves.push("cancelled");
  return moves;
}

export function canMove(from: OrderStatus, to: OrderStatus): boolean {
  return allowedMoves(from).includes(to);
}
