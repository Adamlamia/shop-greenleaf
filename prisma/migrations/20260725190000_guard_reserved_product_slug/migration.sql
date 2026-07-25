-- Guard: "c" is the static category-filter segment under /[catalog]/c/[category].
-- A product slugged "c" would be silently shadowed by route precedence and
-- unreachable. The seed validates this via src/lib/catalog/slugs.ts; this
-- CHECK enforces it for any write path that bypasses the seed (Studio, raw
-- SQL, future admin tooling). Keep in lockstep with RESERVED_PRODUCT_SLUGS.
ALTER TABLE "Product"
  ADD CONSTRAINT "Product_slug_not_reserved" CHECK ("slug" <> 'c');
