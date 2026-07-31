// CORE — do not edit in forks.
// Catalog listing — the [catalog] segment is dynamic so the route label
// ("products", "services", …) is a config decision, never a hardcoded path.
// Any other value for the segment 404s. Renders the CatalogListingTemplate
// (M4-R3); sort/page arrive via searchParams (this page renders per-request
// when they are used — accepted trade-off for stateless sort links).
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/plp/ProductCard";
import { CatalogListingTemplate } from "@/components/pages";
import { CatalogUnavailableError, getProducts, type ProductCardData } from "@/lib/catalog";
import {
  CATALOG_SORT_OPTIONS,
  catalogPageHref,
  parseCatalogSort,
  parsePageParam,
  PLP_PAGE_SIZE,
  toProductCardProps,
} from "@/lib/catalog/view";
import { storeConfig } from "@/lib/config";

// ISR: catalog changes arrive via seed/Prisma Studio, not real-time — 300s
// bounds staleness to minutes while keeping the page static (blueprint §3).
export const revalidate = 300;

export function generateStaticParams(): { catalog: string }[] {
  return [{ catalog: storeConfig.showcase.catalogRouteLabel }];
}

export const metadata: Metadata = {
  title: storeConfig.showcase.catalogRouteLabel,
};

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ catalog: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const [{ catalog }, query] = await Promise.all([params, searchParams]);
  if (catalog !== storeConfig.showcase.catalogRouteLabel) notFound();

  const title = catalog.charAt(0).toUpperCase() + catalog.slice(1);
  const sort = parseCatalogSort(query.sort);

  let products: ProductCardData[];
  try {
    products = await getProducts({ sort });
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    // Template-owned degraded state — header renders, listing is replaced.
    return (
      <CatalogListingTemplate
        unavailable
        header={{ title }}
        toolbar={{ itemCount: 0, sortOptions: CATALOG_SORT_OPTIONS }}
        productCards={null}
        pagination={{ pageCount: 1, currentPage: 1, pageHref: () => `/${catalog}` }}
      />
    );
  }

  const pageCount = Math.max(1, Math.ceil(products.length / PLP_PAGE_SIZE));
  const currentPage = parsePageParam(query.page, pageCount);
  const pageItems = products.slice((currentPage - 1) * PLP_PAGE_SIZE, currentPage * PLP_PAGE_SIZE);

  return (
    <CatalogListingTemplate
      header={{ title }}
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
        pageHref: (page) => catalogPageHref(`/${catalog}`, sort, page),
      }}
    />
  );
}
