// CORE — do not edit in forks.
// Catalog data-access layer (M2). The only path from pages to catalog data.
// All access is through Prisma (parameterized by construction — no raw SQL)
// and every select lists exactly the fields the UI renders (no over-fetch).
//
// DB-unavailable handling: every query is wrapped so callers receive a
// sanitized CatalogUnavailableError (generic message, no connection string,
// no stack semantics) and can render a graceful state instead of crashing.
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/log";

/** Sanitized failure signal — safe to branch on in pages. */
export class CatalogUnavailableError extends Error {
  constructor() {
    super("Catalog data is temporarily unavailable.");
    this.name = "CatalogUnavailableError";
  }
}

async function withCatalog<T>(query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    // Server-side only; never reaches the client response. Structured JSON
    // is the single logging hook (chain #7: legacy console.error collapsed
    // into this line per report #6 §5, with the pinned test rewritten).
    const message = error instanceof Error ? error.message : String(error);
    logger.error("catalog.query_failed", { message });
    throw new CatalogUnavailableError();
  }
}

/* ------------------------------------------------------------------ */
/* Selects — single source for what the UI is allowed to read          */
/* ------------------------------------------------------------------ */
const categorySelect = {
  id: true,
  name: true,
  slug: true,
} satisfies Prisma.CategorySelect;
export type CategorySummary = Prisma.CategoryGetPayload<{ select: typeof categorySelect }>;

const productCardSelect = {
  id: true,
  name: true,
  slug: true,
  priceMinor: true,
  showcaseOnly: true,
  images: true,
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ProductSelect;
export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

const productDetailSelect = {
  ...productCardSelect,
  description: true,
} satisfies Prisma.ProductSelect;
export type ProductDetailData = Prisma.ProductGetPayload<{ select: typeof productDetailSelect }>;

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

// Backstop against unbounded result sets (M2 review). Showcase catalogs are
// tens of rows; pagination is deliberately out of scope until a real need,
// but no query may ask the DB for "everything" without a ceiling.
export const MAX_CATALOG_ROWS = 200;

export function getCategories(): Promise<CategorySummary[]> {
  return withCatalog(() =>
    prisma.category.findMany({
      select: categorySelect,
      orderBy: { name: "asc" },
      take: MAX_CATALOG_ROWS,
    }),
  );
}

/** PLP sort keys (M4 template toolbar). "newest" is the pre-M4 default
 *  ordering, so callers that pass nothing keep the exact old behavior. */
export type CatalogSort = "newest" | "name" | "price-asc" | "price-desc";

const CATALOG_SORT_ORDER: Record<CatalogSort, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: "desc" },
  name: { name: "asc" },
  "price-asc": { priceMinor: "asc" },
  "price-desc": { priceMinor: "desc" },
};

export function getProducts(
  options: { categorySlug?: string; sort?: CatalogSort } = {},
): Promise<ProductCardData[]> {
  return withCatalog(() =>
    prisma.product.findMany({
      where: {
        published: true,
        ...(options.categorySlug ? { category: { slug: options.categorySlug } } : {}),
      },
      select: productCardSelect,
      orderBy: CATALOG_SORT_ORDER[options.sort ?? "newest"],
      take: MAX_CATALOG_ROWS,
    }),
  );
}

export function getFeaturedProducts(count: number): Promise<ProductCardData[]> {
  return withCatalog(() =>
    prisma.product.findMany({
      where: { published: true },
      select: productCardSelect,
      orderBy: { createdAt: "desc" },
      take: count,
    }),
  );
}

/** Returns null for an unknown/unpublished slug (callers map to 404). */
export function getProductBySlug(slug: string): Promise<ProductDetailData | null> {
  return withCatalog(() =>
    prisma.product.findFirst({ where: { slug, published: true }, select: productDetailSelect }),
  );
}

/** Slugs for static generation; failures surface as CatalogUnavailableError
 *  (callers fall back to on-demand rendering). */
export function getProductSlugs(): Promise<string[]> {
  return withCatalog(async () => {
    const rows = await prisma.product.findMany({
      where: { published: true },
      select: { slug: true },
      take: MAX_CATALOG_ROWS,
    });
    return rows.map((row) => row.slug);
  });
}
