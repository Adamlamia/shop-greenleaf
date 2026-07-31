// CORE — do not edit in forks.
// PDP buy box (spec §5.1 section 3; FIXED-TEMPLATE shell). Order follows
// the reference: title → price → swatch slot → CTA slot → trust badges.
// Qty stepper + ADD TO CART are OUT-OF-SCOPE (external payments) — the CTA
// slot receives the existing PayNowForm from the route in R3. Shipping
// policy block is OUT-OF-SCOPE (no fulfillment engine). Rating summary is
// omitted with the reviews system (adjudication row 15).
import type { ReactNode } from "react";

import type { TemplateSwatchOption, TemplateTrustBadge } from "../types";

import { SwatchGroup } from "./SwatchGroup";
import { TrustBadgeRow } from "./TrustBadgeRow";

export interface BuyBoxProps {
  title: string;
  /** Pre-formatted price text (single SKU — adjudication row 12). */
  priceLabel: string;
  /** Optional short description under the price. */
  summary?: string;
  /** Variant swatches — empty for every current product (single-SKU). */
  swatches: TemplateSwatchOption[];
  swatchLabel?: string;
  /** Primary CTA slot — the route mounts PayNowForm (feature-gated) here. */
  ctaSlot: ReactNode;
  trustBadges: TemplateTrustBadge[];
}

export function BuyBox({
  title,
  priceLabel,
  summary,
  swatches,
  swatchLabel,
  ctaSlot,
  trustBadges,
}: BuyBoxProps) {
  return (
    // Mobile reflow (buy box above the gallery ≤768) is owned by
    // ProductDetailTemplate's order classes — single source markup.
    <div className="flex flex-col gap-brand">
      <h1 className="font-brand text-3xl font-bold">{title}</h1>
      <p className="text-2xl text-primary">{priceLabel}</p>
      {summary ? <p className="text-neutral-600">{summary}</p> : null}
      <SwatchGroup label={swatchLabel} options={swatches} />
      <div>{ctaSlot}</div>
      <TrustBadgeRow badges={trustBadges} />
    </div>
  );
}
