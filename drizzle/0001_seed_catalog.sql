INSERT INTO "product_types" ("key", "name", "is_enabled", "display_mode") VALUES
  ('painting', 'Painting', true, 'wall'),
  ('crochet', 'Crochet', false, 'shelf')
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "categories" ("product_type_id", "slug", "name", "sort_order", "is_published")
SELECT pt."id", c.slug, c.name, c.sort_order, true
FROM "product_types" pt
CROSS JOIN (VALUES ('portraits', 'Portraits', 1), ('abstract', 'Abstract', 2), ('nature', 'Nature', 3)) AS c(slug, name, sort_order)
WHERE pt."key" = 'painting'
ON CONFLICT ("product_type_id", "slug") DO NOTHING;
