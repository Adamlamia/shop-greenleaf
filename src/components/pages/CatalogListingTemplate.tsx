// CORE — do not edit in forks.
// PLP (category listing) skeleton (spec §3.1) — header → toolbar →
// [filter slot | grid] → pagination → optional SEO tail. Search results
// would reuse this layout wholesale (spec §6.2), but search is
// TODO(post-v1). Owns the degraded/empty states so the routes stay thin:
// `unavailable` replaces the listing with a catalog-down notice; an empty
// (but healthy) catalog renders an empty-state band instead of the grid.
import type { ReactNode } from "react";

import type { FilterToolbarProps } from "../plp/FilterToolbar";
import type { PaginationBarProps } from "../plp/PaginationBar";
import type { PLPHeaderProps } from "../plp/PLPHeader";

import { FilterPanelSlot, FilterToolbar, PaginationBar, PLPHeader, ProductGrid } from "../plp";

export interface CatalogListingTemplateProps {
  header: PLPHeaderProps;
  toolbar: FilterToolbarProps;
  /** Product card elements (composed by the route from catalog data). */
  productCards: ReactNode;
  pagination: PaginationBarProps;
  /** Degraded-DB state — catalog data source unreachable. */
  unavailable?: boolean;
  /** Optional SEO/editorial tail (CONFIG-SLOT, spec §3.1 section 8). */
  seoTail?: ReactNode;
}

export function CatalogListingTemplate({
  header,
  toolbar,
  productCards,
  pagination,
  unavailable,
  seoTail,
}: CatalogListingTemplateProps) {
  if (unavailable) {
    return (
      <div className="flex flex-col">
        <PLPHeader {...header} />
        <section className="p-brand">
          <div className="rounded-brand border border-neutral-200 bg-neutral-50 p-brand text-center text-neutral-600">
            <p className="font-semibold">Catalog temporarily unavailable</p>
            <p className="mt-1 text-sm">Please check back shortly.</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <PLPHeader {...header} />
      <FilterToolbar {...toolbar} />
      <div className="flex">
        {/* Reserved facet mount point — renders nothing until post-v1. */}
        <FilterPanelSlot />
        <div className="flex-1">
          {toolbar.itemCount === 0 ? (
            <p className="p-brand text-center text-neutral-600">Nothing here yet — check back soon.</p>
          ) : (
            <ProductGrid>{productCards}</ProductGrid>
          )}
        </div>
      </div>
      <PaginationBar {...pagination} />
      {seoTail ? <section className="p-brand text-sm text-neutral-600">{seoTail}</section> : null}
    </div>
  );
}
