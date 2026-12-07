import { eq, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { orderPhotos, orders, orderStatusHistory } from "@/db/schema";
import type { NewOrder, OrderStore, SavedOrder } from "./order-types";

const NEXT_NUMBER = sql`'HA-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('order_number_seq')::text, 4, '0')`;

export function createOrderRepository(db: Database): OrderStore {
  return {
    createCommission(order: NewOrder): Promise<SavedOrder> {
      return db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(orders)
          .values({
            number: NEXT_NUMBER,
            idempotencyKey: order.idempotencyKey,
            kind: "commission",
            status: "new",
            customerName: order.customerName,
            email: order.email,
            whatsapp: order.whatsapp,
            country: order.country,
            notes: order.notes,
            selections: order.selections,
          })
          .onConflictDoNothing({ target: orders.idempotencyKey })
          .returning({ id: orders.id, number: orders.number });
        if (!inserted) {
          const [existing] = await tx
            .select({ id: orders.id, number: orders.number })
            .from(orders)
            .where(eq(orders.idempotencyKey, order.idempotencyKey));
          if (!existing) throw new Error("Order with this idempotency key vanished");
          return { ...existing, created: false };
        }
        if (order.photos.length) {
          await tx.insert(orderPhotos).values(order.photos.map((photo) => ({ ...photo, orderId: inserted.id })));
        }
        await tx.insert(orderStatusHistory).values({ orderId: inserted.id, toStatus: "new", changedBy: "buyer" });
        return { ...inserted, created: true };
      });
    },
  };
}
