import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/admin/status-badge";
import { signedPrivateImageUrl } from "@/lib/cloudinary";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { orderSubject, paymentFromEnv } from "@/modules/orders/invoice";
import { orderChatLink } from "@/modules/orders/order-chat";
import { statusLabel } from "@/modules/orders/order-status";
import { cloudinaryConfig, orderAdminService } from "@/modules/services";
import { InvoiceForm } from "./invoice-form";
import { StatusControl } from "./status-control";

export const metadata: Metadata = { title: "Order" };

const WHEN = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

function dollars(cents: number | null): string {
  if (cents === null) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="border-charcoal/10 bg-canvas border p-5">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await orderAdminService().detail(id);
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    throw new Error("The order could not be loaded");
  }
  const order = result.data;
  const cloud = cloudinaryConfig();
  const chat = orderChatLink(order);
  const s = order.selections;
  const extras = [s.background === true ? "Background change" : null, s.rush === true ? "Rush" : null].filter(Boolean);
  const estimate =
    typeof s.estimateCents === "number" ? formatMoney(s.estimateCents, order.currency) : "Hadi to confirm";
  const canInvoice = order.status === "new" || order.status === "quoted";

  return (
    <article>
      <Link href="/admin/orders" className="text-sienna text-sm underline underline-offset-4">
        All orders
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-page break-all">{order.number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-graphite mt-1 text-sm">Received {WHEN.format(order.createdAt)}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card title="Request">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
              <dt className="text-graphite">Painting</dt>
              <dd>{orderSubject(s)}</dd>
              <dt className="text-graphite">Extras</dt>
              <dd>{extras.length ? extras.join(", ") : "None"}</dd>
              <dt className="text-graphite">Estimate</dt>
              <dd>{estimate}</dd>
              <dt className="text-graphite">Notes</dt>
              <dd className="[overflow-wrap:anywhere] whitespace-pre-line">{order.notes ?? "None"}</dd>
            </dl>
          </Card>

          <Card title={`Photos (${order.photos.length})`}>
            {order.photos.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {order.photos.map((photo, i) => (
                  <li key={photo.cloudinaryId}>
                    <a
                      href={signedPrivateImageUrl(cloud, photo.cloudinaryId, 2000)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-wall block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedPrivateImageUrl(cloud, photo.cloudinaryId, 400)}
                        alt={`Buyer photo ${i + 1}`}
                        width={photo.width}
                        height={photo.height}
                        loading="lazy"
                        className="aspect-square h-auto w-full object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-graphite text-sm">No photos with this request.</p>
            )}
          </Card>

          <Card title="History">
            <ol className="space-y-3 text-sm">
              {order.history.map((entry, i) => (
                <li key={i} className="border-charcoal/10 border-l-2 pl-3">
                  <p>
                    {entry.fromStatus ? `${statusLabel(entry.fromStatus)} → ` : ""}
                    <strong>{statusLabel(entry.toStatus)}</strong>
                  </p>
                  <p className="text-graphite">
                    {WHEN.format(entry.changedAt)} · {entry.changedBy}
                  </p>
                  {entry.note ? <p className="[overflow-wrap:anywhere]">{entry.note}</p> : null}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title="Buyer">
            <p className="font-medium [overflow-wrap:anywhere]">{order.customerName}</p>
            <p className="text-sm break-all">
              <a href={`mailto:${order.email}`} className="text-sienna underline underline-offset-4">
                {order.email}
              </a>
            </p>
            <p className="text-graphite text-sm">{countryName(order.country)}</p>
            {chat ? (
              <a
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center rounded-[2px] bg-[#1f8f4e] px-4 text-sm font-medium text-white"
              >
                WhatsApp +{order.whatsapp}
              </a>
            ) : (
              <p className="text-graphite mt-3 text-sm">No WhatsApp number given.</p>
            )}
          </Card>

          <Card title="Status">
            <StatusControl id={order.id} status={order.status} />
          </Card>

          <Card title="Invoice">
            {canInvoice ? (
              <InvoiceForm
                id={order.id}
                price={dollars(order.quotedCents)}
                shipping={dollars(order.shippingCents)}
                email={order.email}
                ready={paymentFromEnv(process.env) !== null}
              />
            ) : (
              <p className="text-graphite text-sm">Invoices are sent while an order is New or Quoted.</p>
            )}
            {order.invoices.length ? (
              <ul className="border-charcoal/10 mt-5 space-y-2 border-t pt-4 text-sm">
                {order.invoices.map((invoice) => (
                  <li key={invoice.number} className="flex flex-wrap justify-between gap-2">
                    <span>{invoice.number}</span>
                    <span>{formatMoney(invoice.amountCents, invoice.currency)}</span>
                    <span className="text-graphite w-full">
                      {invoice.sentAt ? `Sent ${WHEN.format(invoice.sentAt)}` : "Not sent"}
                      {invoice.paidAt ? ` · Paid ${WHEN.format(invoice.paidAt)}` : ""}
                    </span>
                  </li>
                ))}
                <li>
                  <a
                    href={`/admin/orders/${order.id}/invoice`}
                    target="_blank"
                    className="text-sienna underline underline-offset-4"
                  >
                    Open the latest invoice PDF
                  </a>
                </li>
              </ul>
            ) : null}
          </Card>
        </div>
      </div>
    </article>
  );
}
