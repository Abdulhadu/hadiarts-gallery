import { cn } from "@/lib/cn";
import { statusLabel, type OrderStatus } from "@/modules/orders/order-status";

const TONE: Record<OrderStatus, string> = {
  new: "bg-[#fbe9dc] text-[#8a3f12]",
  quoted: "bg-[#f4ecd6] text-[#6d5413]",
  paid: "bg-[#e3efe0] text-[#2f5a27]",
  sketch_sent: "bg-[#e6eef7] text-[#24476b]",
  painting: "bg-[#e6eef7] text-[#24476b]",
  shipped: "bg-[#ece7f6] text-[#4a3577]",
  delivered: "bg-[#e3efe0] text-[#2f5a27]",
  cancelled: "bg-charcoal/8 text-graphite",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE[status],
        className,
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
