import type { Availability } from "./catalog-types";

export type ProductStatus = "draft" | "published" | "archived";

export type NewProductRow = {
  typeKey: string;
  categoryId: string;
  slug: string;
  title: string;
  summary: string | null;
  story: string | null;
  status: ProductStatus;
  availability: Availability;
  priceCents: number | null;
  currency: string;
  attributes: Record<string, unknown>;
  isFeatured: boolean;
  sortOrder: number;
  publishedAt: Date | null;
};

export interface ProductWriter {
  slugExists(slug: string, exceptId?: string): Promise<boolean>;
  insert(row: NewProductRow): Promise<{ id: string }>;
  update(id: string, row: ProductUpdateRow): Promise<{ slug: string } | null>;
}

export type ProductUpdateRow = Omit<NewProductRow, "slug" | "publishedAt"> & {
  slug?: string;
  publishAt: Date | null;
};
