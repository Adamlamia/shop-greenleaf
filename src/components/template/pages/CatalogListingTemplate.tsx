// CORE — do not edit in forks.
// PLP (category listing) skeleton (spec §3.1) — header → toolbar →
// [filter slot | grid] → pagination. Search results would reuse this
// layout wholesale (spec §6.2), but search is TODO(post-v1). Route
// integration is R3 — src/app/[catalog]/ is NOT rewired yet.
import type { ReactNode } from "react";

import type { FilterToolbarProps } from "../plp/FilterToolbar";
import type { PaginationBarProps } from "../plp/PaginationBar";
import type { PLPHeaderProps } from "../plp/PLPHeader";

import { FilterPanelSlot, FilterToolbar, PaginationBar, PLPHeader, ProductGrid } from "../plp";

export interface CatalogListingTemplateProps {
  header: PLPHeaderProps;
  toolbar: FilterToolbarProps;
  /** Product card elements (existing @/components/ProductCard in R3). */
  productCards: ReactNode;
  pagination: PaginationBarProps;
}

export function CatalogListingTemplate({
  header,
  toolbar,
  productCards,
  pagination,
}: CatalogListingTemplateProps) {
  return (
    <div className="flex flex-col">
      <PLPHeader {...header} />
      <FilterToolbar {...toolbar} />
      <div className="flex">
        {/* Reserved facet mount point — renders nothing until post-v1. */}
        <FilterPanelSlot />
        <div className="flex-1">
          <ProductGrid>{productCards}</ProductGrid>
        </div>
      </div>
      <PaginationBar {...pagination} />
      {/* TODO(M4-R3): PLP SEO/editorial tail (CONFIG-SLOT, spec §3.1
          section 8) — optional per-category content sections. */}
    </div>
  );
}
