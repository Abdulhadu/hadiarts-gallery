import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const displayMode = pgEnum("display_mode", ["wall", "shelf"]);
export const productStatus = pgEnum("product_status", ["draft", "published", "archived"]);
export const availability = pgEnum("availability", ["available", "sold", "commission_sample", "made_to_order"]);
export const MEDIA_KINDS = ["main", "detail", "wall", "process", "reference"] as const;
export const mediaKind = pgEnum("media_kind", MEDIA_KINDS);

export const productTypes = pgTable("product_types", {
  id: id(),
  key: varchar("key", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  isEnabled: boolean("is_enabled").notNull().default(false),
  displayMode: displayMode("display_mode").notNull().default("wall"),
  createdAt: createdAt(),
});

export const categories = pgTable(
  "categories",
  {
    id: id(),
    productTypeId: uuid("product_type_id")
      .notNull()
      .references(() => productTypes.id, { onDelete: "restrict" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "set null" }),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("categories_type_slug_uq").on(t.productTypeId, t.slug),
    index("categories_type_sort_idx").on(t.productTypeId, t.sortOrder),
  ],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    productTypeId: uuid("product_type_id")
      .notNull()
      .references(() => productTypes.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    title: varchar("title", { length: 160 }).notNull(),
    summary: varchar("summary", { length: 300 }),
    story: text("story"),
    status: productStatus("status").notNull().default("draft"),
    availability: availability("availability").notNull().default("available"),
    priceCents: integer("price_cents"),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    attributes: jsonb("attributes").$type<Record<string, unknown>>().notNull().default({}),
    isFeatured: boolean("is_featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("products_listing_idx").on(t.productTypeId, t.status, t.categoryId, t.sortOrder),
    index("products_type_status_sort_idx").on(t.productTypeId, t.status, t.sortOrder, t.id),
    index("products_featured_idx")
      .on(t.sortOrder)
      .where(sql`${t.isFeatured} = true and ${t.status} = 'published'`),
  ],
);

export const productMedia = pgTable(
  "product_media",
  {
    id: id(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    cloudinaryId: varchar("cloudinary_id", { length: 255 }).notNull(),
    kind: mediaKind("kind").notNull().default("main"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    alt: varchar("alt", { length: 255 }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_media_product_sort_idx").on(t.productId, t.sortOrder)],
);

export const commissionOptions = pgTable(
  "commission_options",
  {
    id: id(),
    productTypeId: uuid("product_type_id")
      .notNull()
      .references(() => productTypes.id, { onDelete: "restrict" }),
    sizeKey: varchar("size_key", { length: 20 }).notNull(),
    label: varchar("label", { length: 60 }).notNull(),
    widthCm: integer("width_cm").notNull(),
    heightCm: integer("height_cm").notNull(),
    basePriceCents: integer("base_price_cents"),
    extraFigureCents: integer("extra_figure_cents").notNull().default(0),
    backgroundChangeCents: integer("background_change_cents").notNull().default(0),
    rushCents: integer("rush_cents").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [uniqueIndex("commission_options_type_size_uq").on(t.productTypeId, t.sizeKey)],
);
