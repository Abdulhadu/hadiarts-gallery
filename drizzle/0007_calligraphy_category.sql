INSERT INTO "categories" ("product_type_id", "slug", "name", "sort_order", "is_published")
SELECT pt."id", 'calligraphy', 'Calligraphy', 4, true
FROM "product_types" pt
WHERE pt."key" = 'painting'
ON CONFLICT ("product_type_id", "slug") DO NOTHING;
