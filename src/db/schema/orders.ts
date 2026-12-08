import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { products } from "./catalog";

export const orderKind = pgEnum("order_kind", ["commission", "purchase"]);
export const orderStatus = pgEnum("order_status", [
  "new",
  "quoted",
  "paid",
  "sketch_sent",
  "painting",
  "shipped",
  "delivered",
  "cancelled",
]);
export const packageType = pgEnum("package_type", ["tube", "crate", "box"]);

export const shippingZones = pgTable("shipping_zones", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  countries: varchar("countries", { length: 2 }).array().notNull(),
});

export const shippingRates = pgTable(
  "shipping_rates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    zoneId: uuid("zone_id")
      .notNull()
      .references(() => shippingZones.id, { onDelete: "cascade" }),
    packageType: packageType("package_type").notNull(),
    maxSizeCm: integer("max_size_cm").notNull(),
    minCents: integer("min_cents").notNull(),
    maxCents: integer("max_cents").notNull(),
  },
  (t) => [index("shipping_rates_zone_pkg_size_idx").on(t.zoneId, t.packageType, t.maxSizeCm)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: varchar("number", { length: 20 }).notNull().unique(),
    idempotencyKey: varchar("idempotency_key", { length: 64 }).unique(),
    kind: orderKind("kind").notNull().default("commission"),
    status: orderStatus("status").notNull().default("new"),
    customerName: varchar("customer_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 20 }),
    country: varchar("country", { length: 2 }).notNull(),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    selections: jsonb("selections").$type<Record<string, unknown>>().notNull().default({}),
    quotedCents: integer("quoted_cents"),
    shippingCents: integer("shipping_cents"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_created_idx").on(t.status, t.createdAt.desc()),
    index("orders_created_id_idx").on(t.createdAt.desc(), t.id.desc()),
  ],
);

export const orderPhotos = pgTable(
  "order_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    cloudinaryId: varchar("cloudinary_id", { length: 255 }).notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
  },
  (t) => [index("order_photos_order_idx").on(t.orderId)],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatus("from_status"),
    toStatus: orderStatus("to_status").notNull(),
    note: text("note"),
    changedBy: varchar("changed_by", { length: 254 }).notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_status_history_order_changed_idx").on(t.orderId, t.changedAt)],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    number: varchar("number", { length: 24 }).notNull().unique(),
    amountCents: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("invoices_order_idx").on(t.orderId)],
);
