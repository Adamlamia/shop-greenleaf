// CORE — do not edit in forks.
// Catalog listing view shared by /[catalog] and /[catalog]/c/[category] —
// category filter as static links (keeps both routes ISR-cacheable, see
// the listing pages) plus a graceful empty state.
import Link from "next/link";

import { ProductCard } from "@/components/ProductCard";
import type { CategorySummary, ProductCardData } from "@/lib/catalog";
import { storeConfig } from "@/lib/config";

interface CatalogViewProps {
  products: ProductCardData[];
  categories: CategorySummary[];
  activeCategorySlug?: string;
}

export function CatalogView({ products, categories, activeCategorySlug }: CatalogViewProps) {
  const { catalogRouteLabel } = storeConfig.showcase;

  const filterClass = (active: boolean) =>
    active
      ? "rounded-brand bg-primary px-4 py-2 text-sm text-primary-foreground"
      : "rounded-brand border border-neutral-300 px-4 py-2 text-sm hover:border-primary hover:text-primary";

  return (
    <div className="flex flex-col gap-brand">
      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        <Link href={`/${catalogRouteLabel}`} className={filterClass(!activeCategorySlug)}>
          All
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/${catalogRouteLabel}/c/${category.slug}`}
            className={filterClass(category.slug === activeCategorySlug)}
          >
            {category.name}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        // Empty catalog is a valid state (fresh fork before seeding) — styled
        // message, never a crash.
        <div className="rounded-brand border border-dashed border-neutral-300 p-brand text-center text-neutral-500">
          <p className="font-semibold">Nothing here yet</p>
          <p className="mt-1 text-sm">New items are on the way — check back soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-brand sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
