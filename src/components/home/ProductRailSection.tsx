// CORE — do not edit in forks.
// Product rail — heading + CardSlider of product cards (spec §2.1 section 4
// "best sellers"; adjudication row 6: IN, driven by the existing
// featured-products mechanism; also reused by the PDP "more from this
// category" cross-sell, adjudication row 14). Cards arrive as children so
// the rail stays decoupled from catalog types (routes compose the existing
// ProductCard in R3).
import type { ReactNode } from "react";

import { CardSlider } from "../primitives";

export interface ProductRailSectionProps {
  heading: string;
  /** Optional "view all" style link beside the heading. */
  headingLink?: { label: string; href: string };
  /** Product card elements (e.g. the existing @/components/ProductCard). */
  children: ReactNode;
  slideCount: number;
}

export function ProductRailSection({ heading, headingLink, children, slideCount }: ProductRailSectionProps) {
  // Routes feed this from getFeaturedProducts (home) / the category query
  // (PDP cross-sell); an empty result hides the section entirely.
  if (slideCount === 0) return null;

  return (
    <section className="p-brand">
      <CardSlider heading={heading} headingLink={headingLink} slideCount={slideCount}>
        {children}
      </CardSlider>
    </section>
  );
}
