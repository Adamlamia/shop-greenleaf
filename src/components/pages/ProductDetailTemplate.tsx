// CORE — do not edit in forks.
// PDP skeleton (spec §5.1) — breadcrumbs → [gallery | buy box] →
// accordions → cross-sell rail. The buy-box CTA slot receives the existing
// PayNowForm from the route (feature-gated); qty/ADD-TO-CART and the
// reviews section are out of scope per the mapping table. Owns the
// degraded-DB state (`unavailable`) so the route stays thin.
import type { ReactNode } from "react";

import type { BreadcrumbsProps } from "../pdp/Breadcrumbs";
import type { BuyBoxProps } from "../pdp/BuyBox";
import type { ProductAccordionsProps } from "../pdp/ProductAccordions";
import type { ProductGalleryProps } from "../pdp/ProductGallery";

import { Breadcrumbs, BuyBox, ProductAccordions, ProductGallery } from "../pdp";
import { ProductRailSection } from "../home";

/** Discriminated on `unavailable`: the degraded branch needs no product
 *  data at all (catalog source unreachable — no name, price, or media). */
export type ProductDetailTemplateProps =
  | { unavailable: true }
  | {
      unavailable?: false;
      breadcrumbs: BreadcrumbsProps;
      gallery: ProductGalleryProps;
      buyBox: BuyBoxProps;
      accordions: ProductAccordionsProps;
      /** "More from this category" rail (adjudication row 14 — partial IN). */
      crossSellHeading?: string;
      crossSellCards?: ReactNode;
      crossSellCount?: number;
    };

export function ProductDetailTemplate(props: ProductDetailTemplateProps) {
  if (props.unavailable) {
    return (
      <section className="p-brand">
        <div className="rounded-brand border border-neutral-200 bg-neutral-50 p-brand text-center text-neutral-600">
          <p className="font-semibold">Catalog temporarily unavailable</p>
          <p className="mt-1 text-sm">Please check back shortly.</p>
        </div>
      </section>
    );
  }

  const {
    breadcrumbs,
    gallery,
    buyBox,
    accordions,
    crossSellHeading,
    crossSellCards,
    crossSellCount,
  } = props;

  return (
    <div className="flex flex-col">
      <Breadcrumbs {...breadcrumbs} />
      {/* Single markup source: CSS order puts the buy box above the gallery
          ≤768 and restores gallery-left ≥768 (spec §5.2). */}
      <div className="flex flex-col gap-brand p-brand md:flex-row">
        <div className="order-2 md:order-1 md:w-3/5">
          <ProductGallery {...gallery} />
        </div>
        <div className="order-1 md:order-2 md:w-2/5">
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
