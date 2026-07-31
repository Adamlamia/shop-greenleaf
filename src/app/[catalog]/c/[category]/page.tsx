// CORE — do not edit in forks.
// Category-filtered listing. Path-based filtering (…/c/[category]) instead
// of ?category= searchParams deliberately: searchParams force per-request
// dynamic rendering, while path segments keep every filtered view fully
// ISR-cacheable (blueprint §3 rationale). Sort/page still arrive via
// searchParams (M4-R3) — same accepted trade-off as the unfiltered listing.
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/plp/ProductCard";
import { CatalogListingTemplate } from "@/components/pages";
import {
  CatalogUnavailableError,
  getCategories,
  getProducts,
  type CategorySummary,
  type ProductCardData,
} from "@/lib/catalog";
import {
  CATALOG_SORT_OPTIONS,
  catalogPageHref,
  parseCatalogSort,
  parsePageParam,
  PLP_PAGE_SIZE,
  toProductCardProps,
} from "@/lib/catalog/view";
import { storeConfig } from "@/lib/config";

// ISR: same rationale/interval as the unfiltered listing.
export const revalidate = 300;

export async function generateStaticParams(): Promise<{ catalog: string; category: string }[]> {
  const label = storeConfig.showcase.catalogRouteLabel;
  try {
    const categories = await getCategories();
    return categories.map((category) => ({ catalog: label, category: category.slug }));
  } catch {
    // DB unavailable at build — fall back to on-demand rendering (ISR).
    return [];
  }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ catalog: string; category: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const [{ catalog, category }, query] = await Promise.all([params, searchParams]);
  if (catalog !== storeConfig.showcase.catalogRouteLabel) notFound();

  const sort = parseCatalogSort(query.sort);

  let categories: CategorySummary[];
  let products: ProductCardData[];
  try {
    [categories, products] = await Promise.all([
      getCategories(),
      getProducts({ categorySlug: category, sort }),
    ]);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    // Template-owned degraded state — the category name is unknown with the
    // DB down, so the header falls back to the catalog label.
    return (
      <CatalogListingTemplate
        unavailable
        header={{ title: catalog.charAt(0).toUpperCase() + catalog.slice(1) }}
        toolbar={{ itemCount: 0, sortOptions: CATALOG_SORT_OPTIONS }}
        productCards={null}
        pagination={{ pageCount: 1, currentPage: 1, pageHref: () => `/${catalog}` }}
      />
    );
  }

  const active = categories.find((c) => c.slug === category);
  if (!active) notFound(); // unknown category → 404, no error leak

  const basePath = `/${catalog}/c/${category}`;
  const pageCount = Math.max(1, Math.ceil(products.length / PLP_PAGE_SIZE));
  const currentPage = parsePageParam(query.page, pageCount);
  const pageItems = products.slice((currentPage - 1) * PLP_PAGE_SIZE, currentPage * PLP_PAGE_SIZE);

  return (
    <CatalogListingTemplate
      header={{ title: active.name }}
      toolbar={{
        itemCount: products.length,
        sortOptions: CATALOG_SORT_OPTIONS,
        activeSort: sort,
      }}
      productCards={pageItems.map((product) => (
        <ProductCard key={product.id} {...toProductCardProps(product)} />
      ))}
      pagination={{
        pageCount,
        currentPage,
        pageHref: (page) => catalogPageHref(basePath, sort, page),
      }}
    />
  );
}
