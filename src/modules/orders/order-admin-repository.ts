import { sizeText } from "@/modules/commission/custom-size";
import { and, asc, count, desc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { invoices, orderPhotos, orders, orderStatusHistory } from "@/db/schema";
import type { OrderAdminStore, OrderListQuery, StatusChange } from "./order-admin-types";
import type { OrderStatus } from "./order-status";

const INVOICE_ORDER = [asc(sql`length(${invoices.number})`), asc(invoices.number)];

export function createOrderAdminRepository(db: Database): OrderAdminStore {
  return {
    async list(query: OrderListQuery) {
      const filters: SQL[] = [];
      if (query.status) filters.push(eq(orders.status, query.status));
      if (query.after) {
        filters.push(
          sql`(${orders.createdAt}, ${orders.id}) < (${query.after.createdAt.toISOString()}::timestamptz, ${query.after.id}::uuid)`,
        );
      }
      const photoCount = db
        .select({ n: count().as("n") })
        .from(orderPhotos)
        .where(eq(orderPhotos.orderId, orders.id))
        .as("photo_count");
      const rows = await db
        .select({
          id: orders.id,
          number: orders.number,
          status: orders.status,
          customerName: orders.customerName,
          country: orders.country,
          selections: orders.selections,
          createdAt: orders.createdAt,
          photoCount: photoCount.n,
        })
        .from(orders)
        .leftJoinLateral(photoCount, sql`true`)
        .where(and(...filters))
        .orderBy(desc(orders.createdAt), desc(orders.id))
        .limit(query.limit);
      return rows.map(({ selections, photoCount: n, ...row }) => ({
        ...row,
        typeKey: typeof selections.type === "string" ? selections.type : null,
        sizeKey: typeof selections.sizeKey === "string" ? selections.sizeKey : null,
        sizeText: sizeText(selections),
        photoCount: Number(n ?? 0),
      }));
    },

    async detail(id: string) {
      const [order] = await db.select().from(orders).where(eq(orders.id, id));
      if (!order) return null;
      const [photos, history, invoiceRows] = await Promise.all([
        db
          .select({ cloudinaryId: orderPhotos.cloudinaryId, width: orderPhotos.width, height: orderPhotos.height })
          .from(orderPhotos)
          .where(eq(orderPhotos.orderId, id))
          .orderBy(asc(orderPhotos.cloudinaryId)),
        db
          .select({
            fromStatus: orderStatusHistory.fromStatus,
            toStatus: orderStatusHistory.toStatus,
            changedBy: orderStatusHistory.changedBy,
            changedAt: orderStatusHistory.changedAt,
            note: orderStatusHistory.note,
          })
          .from(orderStatusHistory)
          .where(eq(orderStatusHistory.orderId, id))
          .orderBy(asc(orderStatusHistory.changedAt), asc(orderStatusHistory.id)),
        db
          .select({
            number: invoices.number,
            amountCents: invoices.amountCents,
            currency: invoices.currency,
            sentAt: invoices.sentAt,
            paidAt: invoices.paidAt,
          })
          .from(invoices)
          .where(eq(invoices.orderId, id))
          .orderBy(...INVOICE_ORDER),
      ]);
      return {
        id: order.id,
        number: order.number,
        status: order.status,
        customerName: order.customerName,
        email: order.email,
        whatsapp: order.whatsapp,
        country: order.country,
        notes: order.notes,
        selections: order.selections,
        quotedCents: order.quotedCents,
        shippingCents: order.shippingCents,
        currency: order.currency,
        createdAt: order.createdAt,
        photos,
        history,
        invoices: invoiceRows,
      };
    },

    changeStatus(id: string, from: OrderStatus, to: OrderStatus, by: string, note?: string): Promise<StatusChange> {
      return db.transaction(async (tx) => {
        const moved = await tx
          .update(orders)
          .set({ status: to })
          .where(and(eq(orders.id, id), eq(orders.status, from)))
          .returning({ id: orders.id });
        if (!moved.length) {
          const [exists] = await tx.select({ id: orders.id }).from(orders).where(eq(orders.id, id));
          return exists ? "conflict" : "missing";
        }
        await tx
          .insert(orderStatusHistory)
          .values({ orderId: id, fromStatus: from, toStatus: to, changedBy: by, note: note ?? null });
        if (to === "paid") {
          await tx
            .update(invoices)
            .set({ paidAt: new Date() })
            .where(and(eq(invoices.orderId, id), isNull(invoices.paidAt)));
        } else if (from === "paid" && to === "quoted") {
          await tx.update(invoices).set({ paidAt: null }).where(eq(invoices.orderId, id));
        }
        return "ok";
      });
    },

    recordInvoice(id, input) {
      return db.transaction(async (tx) => {
        const [order] = await tx
          .select({ number: orders.number, status: orders.status, currency: orders.currency })
          .from(orders)
          .where(eq(orders.id, id))
          .for("update");
        if (!order) return "missing" as const;
        if (!["new", "quoted"].includes(order.status)) return "conflict" as const;
        await tx
          .update(orders)
          .set({ quotedCents: input.quotedCents, shippingCents: input.shippingCents, status: "quoted" })
          .where(eq(orders.id, id));
        if (order.status === "new") {
          await tx
            .insert(orderStatusHistory)
            .values({ orderId: id, fromStatus: "new", toStatus: "quoted", changedBy: input.by });
        }
        const [{ n }] = (await tx.select({ n: count() }).from(invoices).where(eq(invoices.orderId, id))) as [
          { n: number },
        ];
        const amountCents = input.quotedCents + input.shippingCents;
        const invoiceNumber = `${order.number}-${Number(n) + 1}`;
        await tx.insert(invoices).values({ orderId: id, number: invoiceNumber, amountCents, currency: order.currency });
        return { invoiceNumber, amountCents, status: "quoted" as const };
      });
    },

    async markInvoiceSent(invoiceNumber: string) {
      await db
        .update(invoices)
        .set({ sentAt: new Date() })
        .where(inArray(invoices.number, [invoiceNumber]));
    },
  };
}
