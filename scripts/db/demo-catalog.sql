-- Load into the local Compose database with psql -v ON_ERROR_STOP=1.
BEGIN;
-- Preview-only coupon for testing the local shopping journey.
INSERT INTO discount_codes (code,type,value,currency,active)
VALUES ('STUDIO10','percentage',1000,'INR',true) ON CONFLICT (code) DO NOTHING;
INSERT INTO markets (code,name,currency,countries,status)
VALUES ('IN','India','INR','["IN"]','active') ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE demo_catalog (slug text, title text, kind product_type, description text, photo text, amount integer) ON COMMIT DROP;
INSERT INTO demo_catalog VALUES
 ('studio-demo-field-shell','Field Shell','apparel','An ice-blue hooded layer with a relaxed silhouette.','parka.jpg',480000),
 ('studio-demo-motion-shell','Motion Shell','apparel','A light outer layer from the studio movement edit.','motion.jpg',360000),
 ('studio-demo-chroma-print','Chroma Study','poster','An abstract colour study on matte paper.','print.webp',120000),
 ('studio-demo-city-print','City Study','poster','An architectural fashion photograph on matte paper.','style.webp',145000);

INSERT INTO products (slug,title,product_type,description,status,published_at)
SELECT slug,title,kind,description,'active',now() FROM demo_catalog ON CONFLICT (slug) DO NOTHING;
INSERT INTO categories (slug,name) VALUES ('studio-demo-editions','Studio editions') ON CONFLICT (slug) DO NOTHING;
INSERT INTO product_categories (product_id,category_id)
SELECT p.id,c.id FROM demo_catalog d JOIN products p USING(slug) CROSS JOIN categories c WHERE c.slug='studio-demo-editions'
ON CONFLICT DO NOTHING;
INSERT INTO product_media (product_id,cloudinary_public_id,alt_text,role)
SELECT p.id,'local-demo/'||d.photo,d.title,'hero' FROM demo_catalog d JOIN products p USING(slug) ON CONFLICT DO NOTHING;
INSERT INTO product_variants (product_id,sku,title,option_values)
SELECT p.id, d.slug||'-'||opt,opt, jsonb_build_object('Size',opt)
FROM demo_catalog d JOIN products p USING(slug)
CROSS JOIN LATERAL unnest(CASE WHEN d.kind='apparel' THEN ARRAY['S','M','L'] ELSE ARRAY['A3','A2'] END) AS opt
ON CONFLICT (sku) DO NOTHING;
INSERT INTO product_variant_prices (variant_id,market_id,price_minor,currency)
SELECT v.id,m.id,d.amount + CASE WHEN v.title='A2' THEN 40000 ELSE 0 END,'INR'
FROM demo_catalog d JOIN products p USING(slug) JOIN product_variants v ON v.product_id=p.id CROSS JOIN markets m
WHERE m.code='IN' ON CONFLICT DO NOTHING;
WITH added AS (
  INSERT INTO inventory_items (variant_id,available_quantity)
  SELECT v.id,12 FROM demo_catalog d JOIN products p USING(slug) JOIN product_variants v ON v.product_id=p.id
  ON CONFLICT DO NOTHING RETURNING id
)
INSERT INTO inventory_movements (inventory_item_id,type,quantity_delta,reason)
SELECT id,'adjustment',12,'Opening stock for local demo' FROM added;
COMMIT;
