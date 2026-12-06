import { relations } from "drizzle-orm";
import { categories, productMedia, products, productTypes } from "./catalog";

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  productType: one(productTypes, { fields: [products.productTypeId], references: [productTypes.id] }),
  media: many(productMedia),
}));

export const productMediaRelations = relations(productMedia, ({ one }) => ({
  product: one(products, { fields: [productMedia.productId], references: [products.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));
