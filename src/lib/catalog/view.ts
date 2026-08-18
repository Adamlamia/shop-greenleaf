// CORE — do not edit in forks.
// Catalog → template view-model mapping shared by the routes (M4-R3).
// Routes stay thin: they fetch via src/lib/catalog and hand these mappers
// the raw records; components stay presentational (no lib imports there).
import type { ProductCardProps } from "@/components/plp/ProductCard";
import type { TemplateSortOption } from "@/components/types";

import { storeConfig } from "@/lib/config";
import { contentImageUrl } from "@/lib/content";
import { displayPrice } from "@/lib/format";

import type { CatalogSort, ProductCardData } from ".";

/** PLP page size — windowed pagination kicks in past this many items.
 *  Bounded above by MAX_CATALOG_ROWS (200), so at most 9 pages. */
export const PLP_PAGE_SIZE = 24;

/** Toolbar options — value strings are the searchParams contract. */
export const CATALOG_SORT_OPTIONS: TemplateSortOption[] = [
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

/** Narrows an arbitrary ?sort= value; unknown/absent → default ordering. */
export function parseCatalogSort(value: string | undefined): CatalogSort {
  return CATALOG_SORT_OPTIONS.some((option) => option.value === value)
    ? (value as CatalogSort)
    : "newest";
}

/** Clamps a strict ?page= value into [1, pageCount]. Anything that is not
 *  purely digits ("2zz", "1.5", "-4") falls back to page 1 — consistent with
 *  the strict sort param above (M4-R4 defect (e): no parseInt leniency). */
export function parsePageParam(value: string | undefined, pageCount: number): number {
  if (value !== undefined && !/^\d+$/.test(value)) return 1;
  const parsed = Number.parseInt(value ?? "1", 10);
  return Math.min(Math.max(parsed, 1), Math.max(pageCount, 1));
}

/** Href builder for FilterToolbar/PaginationBar navigation — default sort
 *  and page 1 drop their params so canonical URLs stay clean. */
export function catalogPageHref(basePath: string, sort: CatalogSort, page: number): string {
  const params = new URLSearchParams();
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/** Maps a catalog record to the presentational product-card contract. */
export function toProductCardProps(product: ProductCardData): ProductCardProps {
  const cover = product.images[0];
  return {
    href: `/${storeConfig.showcase.catalogRouteLabel}/${product.slug}`,
    image: cover ? { src: contentImageUrl(cover), alt: product.name } : undefined,
    categoryLabel: product.category?.name,
    name: product.name,
    priceLabel: displayPrice(product),
  };
}
