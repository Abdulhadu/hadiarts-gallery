INSERT INTO "commission_options" ("product_type_id", "size_key", "label", "width_cm", "height_cm", "base_price_cents")
SELECT pt."id", s.size_key, s.label, s.width_cm, s.height_cm, NULL
FROM "product_types" pt
CROSS JOIN (VALUES
  ('12x16', '12 × 16 in', 30, 41),
  ('16x20', '16 × 20 in', 41, 51),
  ('18x24', '18 × 24 in', 46, 61),
  ('24x36', '24 × 36 in', 61, 91),
  ('30x40', '30 × 40 in', 76, 102)
) AS s(size_key, label, width_cm, height_cm)
WHERE pt."key" = 'painting'
ON CONFLICT ("product_type_id", "size_key") DO NOTHING;
--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS "order_number_seq" START 1;
