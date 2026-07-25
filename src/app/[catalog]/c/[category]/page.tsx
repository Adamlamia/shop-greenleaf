// CORE — do not edit in forks.
// Category-filtered listing. Path-based filtering (…/c/[category]) instead
// of ?category= searchParams deliberately: searchParams force per-request
// dynamic rendering, while path segments keep every filtered view fully
// ISR-cacheable (blueprint §3 rationale).
import { notFound } from "next/navigation";

import { CatalogUnavailable } from "@/components/CatalogUnavailable";
import { CatalogView } from "@/components/CatalogView";
import {
  CatalogUnavailableError,
  getCategories,
  getProducts,
  type CategorySummary,
  type ProductCardData,
} from "@/lib/catalog";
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
}: {
  params: Promise<{ catalog: string; category: string }>;
}) {
  const { catalog, category } = await params;
  if (catalog !== storeConfig.showcase.catalogRouteLabel) notFound();

  let categories: CategorySummary[];
  let products: ProductCardData[];
  try {
    [categories, products] = await Promise.all([
      getCategories(),
      getProducts({ categorySlug: category }),
    ]);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return (
      <main className="mx-auto max-w-6xl p-brand">
        <CatalogUnavailable />
      </main>
    );
  }

  const active = categories.find((c) => c.slug === category);
  if (!active) notFound(); // unknown category → 404, no error leak

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-brand p-brand">
      <h1 className="text-3xl font-bold">{active.name}</h1>
      <CatalogView products={products} categories={categories} activeCategorySlug={category} />
    </main>
  );
}
