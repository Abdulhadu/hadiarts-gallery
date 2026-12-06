import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { products } from "./catalog";
import { orders } from "./orders";

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    name: varchar("name", { length: 120 }).notNull(),
    country: varchar("country", { length: 2 }),
    rating: integer("rating").notNull(),
    body: text("body").notNull(),
    consent: boolean("consent").notNull().default(false),
    isApproved: boolean("is_approved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reviews_visible_idx").on(t.isApproved, t.consent, t.createdAt)],
);

export const faqs = pgTable(
  "faqs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: varchar("question", { length: 300 }).notNull(),
    answer: text("answer").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
  },
  (t) => [index("faqs_published_sort_idx").on(t.isPublished, t.sortOrder)],
);

export type GalleryLayout = {
  wings: { categoryId: string; productIds: string[] }[];
  featured: string[];
};

export const galleryLayouts = pgTable("gallery_layouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  version: integer("version").notNull().unique(),
  layout: jsonb("layout").$type<GalleryLayout>().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});
