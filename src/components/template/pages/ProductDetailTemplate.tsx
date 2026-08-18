// CORE — do not edit in forks.
// PDP skeleton (spec §5.1) — breadcrumbs → [gallery | buy box] →
// accordions → cross-sell rail. The buy-box CTA slot receives the existing
// PayNowForm from the route in R3 (feature-gated); qty/ADD-TO-CART and the
// reviews section are out of scope per the mapping table. Route
// integration is R3 — src/app/[catalog]/[slug]/ is NOT rewired yet.
import type { ReactNode } from "react";

import type { BreadcrumbsProps } from "../pdp/Breadcrumbs";
import type { BuyBoxProps } from "../pdp/BuyBox";
import type { ProductAccordionsProps } from "../pdp/ProductAccordions";
import type { ProductGalleryProps } from "../pdp/ProductGallery";

import { Breadcrumbs, BuyBox, ProductAccordions, ProductGallery } from "../pdp";
import { ProductRailSection } from "../home";

export interface ProductDetailTemplateProps {
  breadcrumbs: BreadcrumbsProps;
  gallery: ProductGalleryProps;
  buyBox: BuyBoxProps;
  accordions: ProductAccordionsProps;
  /** "More from this category" rail (adjudication row 14 — partial IN). */
  crossSellHeading?: string;
  crossSellCards?: ReactNode;
  crossSellCount?: number;
}

export function ProductDetailTemplate({
  breadcrumbs,
  gallery,
  buyBox,
  accordions,
  crossSellHeading,
  crossSellCards,
  crossSellCount,
}: ProductDetailTemplateProps) {
  return (
    <div className="flex flex-col">
      <Breadcrumbs {...breadcrumbs} />
      {/* TODO(M4-R3): responsive delta — buy box reflows above the gallery
          ≤768 from this single markup source (spec §5.2). */}
      <div className="flex flex-col gap-brand p-brand md:flex-row">
        <div className="md:w-3/5">
          <ProductGallery {...gallery} />
        </div>
        <div className="md:w-2/5">
          <BuyBox {...buyBox} />
        </div>
      </div>
      <div className="px-brand">
        <ProductAccordions {...accordions} />
      </div>
      {crossSellHeading && crossSellCount && crossSellCount > 0 ? (
        <ProductRailSection heading={crossSellHeading} slideCount={crossSellCount}>
          {crossSellCards}
        </ProductRailSection>
      ) : null}
      {/* TODO(post-v1): "recently viewed" / "accessories" cross-sell tabs
          (adjudication row 14) — needs product-relation data. */}
    </div>
  );
}
