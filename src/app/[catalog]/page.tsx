// CORE — do not edit in forks.
// Catalog listing — the [catalog] segment is dynamic so the route label
// ("products", "services", …) is a config decision, never a hardcoded path.
// Any other value for the segment 404s.
import type { Metadata } from "next";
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
}: {
  params: Promise<{ catalog: string }>;
}) {
  const { catalog } = await params;
  if (catalog !== storeConfig.showcase.catalogRouteLabel) notFound();

  let categories: CategorySummary[];
  let products: ProductCardData[];
  try {
    [categories, products] = await Promise.all([getCategories(), getProducts()]);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return (
      <main className="mx-auto max-w-6xl p-brand">
        <CatalogUnavailable />
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-brand p-brand">
      <h1 className="text-3xl font-bold capitalize">{catalog}</h1>
      <CatalogView products={products} categories={categories} />
    </main>
  );
}
