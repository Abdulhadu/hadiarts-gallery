ALTER TYPE "public"."media_kind" ADD VALUE 'reference';--> statement-breakpoint
CREATE INDEX "products_type_status_sort_idx" ON "products" USING btree ("product_type_id","status","sort_order","id");