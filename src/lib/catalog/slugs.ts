// CORE — do not edit in forks.
// Product slug contract (M2 review round). "c" is the static category-filter
// segment under /[catalog]/c/[category]; App Router precedence means a
// product slugged exactly "c" would be silently shadowed and unreachable.
// A seed-file comment is a convention, not a guard — this module makes the
// rule structural. It is enforced twice:
//   1. prisma/seed.ts validates every slug through productSlugSchema
//      (loud, readable error at seed time), and
//   2. the database CHECK constraint "Product_slug_not_reserved"
//      (migration guard_reserved_product_slug) rejects writes from any
//      path that bypasses the seed — forks cannot ship a shadowed product.
import { z } from "zod";

/** Route segments that products may never use as slugs. */
export const RESERVED_PRODUCT_SLUGS: readonly string[] = ["c"];

export const productSlugSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'product slugs must be lowercase-kebab (e.g. "deep-cleaning")',
  )
  .refine((slug) => !RESERVED_PRODUCT_SLUGS.includes(slug), (slug) => ({
    message: `"${slug}" is a reserved route segment (the category-filter path under /[catalog]) — a product with this slug would be unreachable. Pick a different slug.`,
  }));
