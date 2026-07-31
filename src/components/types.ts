// CORE — do not edit in forks.
// Presentational prop types shared across the M4 template skeleton
// (docs/reference/polywood/POLYWOOD_SKELETON.md §8). These are display
// contracts only: every string arrives pre-formatted (labels, price text)
// and every asset arrives as a resolved URL — no Prisma types, no config
// imports. Data wiring lives in the routes (src/app/**), which map catalog
// records and validated config/content into these shapes.

/** A single navigable link (nav items, footer links, breadcrumbs, CTAs). */
export interface TemplateLink {
  label: string;
  href: string;
}

/** A resolved image reference — src is a final URL (content route or CDN).
 *  width/height are optional intrinsic dimensions for next/image sizing
 *  (config-declared where the asset comes from store.config.ts). */
export interface TemplateImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

/** Top-level nav item; children render as a simple dropdown (spec §1.3 —
 *  mega-menu with promo cards is TODO(post-v1) per the scope adjudication). */
export interface TemplateNavItem extends TemplateLink {
  children?: TemplateLink[];
}

/** Value-prop item (icon pillars, "the difference" strip — spec §8 row 8/34). */
export interface TemplateValueProp {
  /** Resolved icon/image URL; optional so text-only strips render. */
  icon?: TemplateImage;
  title: string;
  body: string;
  link?: TemplateLink;
}

/** Static testimonial from landing content (adjudication row 7 — config
 *  testimonials replace the Polywood review-backed carousel). */
export interface TemplateTestimonial {
  quote: string;
  name: string;
  /** 0–5; rendering is presentational only. */
  rating?: number;
  productLabel?: string;
}

/** Press quote row item (spec §8 row 15). */
export interface TemplatePressQuote {
  outlet: string;
  quote: string;
}

/** Trust badge (spec §8 row 31). */
export interface TemplateTrustBadge {
  icon?: TemplateImage;
  label: string;
}

/** One PDP accordion section (details / dimensions / materials — spec §5). */
export interface TemplateAccordionItem {
  title: string;
  body: string;
  defaultOpen?: boolean;
}

/** Swatch option — renders only when variant data exists (adjudication
 *  row 12: single-SKU stands; slot renders nothing without data). */
export interface TemplateSwatchOption {
  name: string;
  /** Hex chip color; falls back to a neutral chip when absent. */
  colorHex?: string;
  priceLabel?: string;
}

/** Footer link group (spec §7.3 taxonomy — groups are fork-defined). */
export interface TemplateFooterGroup {
  title: string;
  links: TemplateLink[];
}

/** Social network link (icon rendering resolved in R3). */
export interface TemplateSocialLink {
  network: string;
  href: string;
}

/** Sort option for the PLP toolbar (adjudication row 11 — sort only,
 *  facets deferred). */
export interface TemplateSortOption {
  value: string;
  label: string;
}

/** Content-page step (spec §8 row 35). */
export interface TemplateStep {
  image?: TemplateImage;
  label: string;
  body: string;
}
