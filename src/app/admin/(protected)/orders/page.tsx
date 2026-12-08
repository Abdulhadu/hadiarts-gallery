import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";
import { countryName } from "@/lib/countries";
import { COMMISSION_TYPES } from "@/modules/commission/commission-types";
import { ORDER_STATUSES, statusLabel, type OrderStatus } from "@/modules/orders/order-status";
import { orderAdminService } from "@/modules/services";

export const metadata: Metadata = { title: "Orders" };

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

type Props = { searchParams: Promise<{ status?: string; cursor?: string }> };

function typeLabel(key: string | null) {
  return COMMISSION_TYPES.find((t) => t.key === key)?.label ?? "Order";
}

export default async function OrdersPage({ searchParams }: Props) {
  const { status, cursor } = await searchParams;
  const active = ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : undefined;
  const result = await orderAdminService().list({ status: active, cursor });
  const query = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => Boolean(e[1])));
    return params.size ? `/admin/orders?${params}` : "/admin/orders";
  };

  return (
    <section>
      <h1 className="text-page">Orders</h1>
      <nav aria-label="Filter by status" className="-mx-5 mt-6 overflow-x-auto px-5">
        <ul className="flex gap-2 pb-2">
          {[undefined, ...ORDER_STATUSES].map((s) => (
            <li key={s ?? "all"}>
              <Link
                href={query({ status: s })}
                aria-current={active === s ? "page" : undefined}
                className={cn(
                  "border-charcoal/15 hover:border-sienna inline-flex min-h-10 items-center rounded-full border px-4 text-sm whitespace-nowrap",
                  active === s && "bg-charcoal text-canvas border-charcoal",
                )}
              >
                {s ? statusLabel(s) : "All"}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {!result.ok ? (
        <p role="alert" className="mt-8 text-[#a3341f]">
          Orders could not be loaded. Run pnpm db:migrate, then reload.
        </p>
      ) : result.data.orders.length === 0 ? (
        <p className="text-graphite mt-10">
          {active
            ? `No ${statusLabel(active).toLowerCase()} orders.`
            : "No orders yet. New commission requests appear here."}
        </p>
      ) : (
        <>
          <ul className="border-charcoal/10 mt-6 divide-y border-y">
            {result.data.orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="hover:bg-wall grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-1 py-4 md:grid-cols-[9rem_1fr_11rem_11rem_7rem] md:items-center"
                >
                  <span className="font-medium md:order-1">{order.number}</span>
                  <StatusBadge
                    status={order.status}
                    className="self-start justify-self-end md:order-5 md:self-center md:justify-self-start"
                  />
                  <span className="col-span-2 md:order-2 md:col-span-1">
                    {order.customerName}
                    <span className="text-graphite"> · {countryName(order.country)}</span>
                  </span>
                  <span className="text-graphite col-span-2 text-sm md:order-3 md:col-span-1">
                    {typeLabel(order.typeKey)}
                    {order.sizeKey ? `, ${order.sizeKey.replace("x", " × ")} in` : ""}
                  </span>
                  <span className="text-graphite col-span-2 text-sm md:order-4 md:col-span-1">
                    {DATE.format(order.createdAt)} · {order.photoCount} photo{order.photoCount === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {result.data.nextCursor ? (
            <Link
              href={query({ status: active, cursor: result.data.nextCursor })}
              className="border-charcoal/25 hover:border-sienna mt-6 inline-flex min-h-11 items-center rounded-[2px] border px-5"
            >
              Older orders
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}
