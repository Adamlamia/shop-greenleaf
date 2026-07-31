// CORE — do not edit in forks.
// Homepage skeleton (spec §2.1) — presentational composition of the home
// sections in reference order: hero → value props → category slider →
// product rail → editorial splits → press quotes → testimonials →
// full-bleed banner. Every section is optional-by-data: absent props (or
// empty arrays) collapse the section. Owns the degraded state for the
// catalog-backed sections (featuredUnavailable) so the route stays thin.
import type { ReactNode } from "react";

import type { EditorialSplitProps } from "../home/EditorialSplit";
import type { FullBleedBannerProps } from "../home/FullBleedBanner";
import type { HeroBannerProps } from "../home/HeroBanner";
import type { CategoryCardProps } from "../home/CategoryCard";
import type { TemplatePressQuote, TemplateTestimonial, TemplateValueProp } from "../types";

import { CardSlider } from "../primitives";
import {
  CategoryCard,
  EditorialSplit,
  FullBleedBanner,
  HeroBanner,
  PressQuoteRow,
  ProductRailSection,
  TestimonialCarousel,
  ValuePropStrip,
} from "../home";

export interface HomeTemplateProps {
  hero: HeroBannerProps;
  valueProps: TemplateValueProp[];
  valuePropsHeading?: string;
  /** Category slider cards (from catalog categories). */
  categories: CategoryCardProps[];
  categoriesHeading?: string;
  /** Featured-product rail (adjudication row 6). */
  featuredHeading: string;
  featuredCards: ReactNode;
  featuredCount: number;
  /** Degraded-DB state — catalog data source unreachable. */
  featuredUnavailable?: boolean;
  /** Legacy landing text sections rendered as simple copy bands. */
  textSections?: { heading: string; body: string }[];
  /** Editorial section stack from landing content (CONFIG-SLOT). */
  editorialBlocks: EditorialSplitProps[];
  pressQuotes: TemplatePressQuote[];
  testimonials: TemplateTestimonial[];
  testimonialsHeading?: string;
  closingBanner?: FullBleedBannerProps;
}

export function HomeTemplate({
  hero,
  valueProps,
  valuePropsHeading,
  categories,
  categoriesHeading,
  featuredHeading,
  featuredCards,
  featuredCount,
  featuredUnavailable,
  textSections,
  editorialBlocks,
  pressQuotes,
  testimonials,
  testimonialsHeading,
  closingBanner,
}: HomeTemplateProps) {
  return (
    <div className="flex flex-col">
      <HeroBanner {...hero} />
      <ValuePropStrip heading={valuePropsHeading} items={valueProps} />
      {categories.length > 0 ? (
        <section className="p-brand">
          <CardSlider heading={categoriesHeading} slideCount={categories.length}>
            {categories.map((category) => (
              <CategoryCard key={category.href} {...category} />
            ))}
          </CardSlider>
        </section>
      ) : null}
      {featuredUnavailable ? (
        <section className="p-brand">
          <div className="rounded-brand border border-neutral-200 bg-neutral-50 p-brand text-center text-neutral-600">
            <p className="font-semibold">Catalog temporarily unavailable</p>
            <p className="mt-1 text-sm">Please check back shortly.</p>
          </div>
        </section>
      ) : featuredCount > 0 ? (
        <ProductRailSection heading={featuredHeading} slideCount={featuredCount}>
          {featuredCards}
        </ProductRailSection>
      ) : null}
      {textSections?.map((section) => (
        <section key={section.heading} className="p-brand">
          <h2 className="mb-2 font-brand text-2xl font-semibold">{section.heading}</h2>
          <p className="max-w-prose text-neutral-600">{section.body}</p>
        </section>
      ))}
      {editorialBlocks.map((block) => (
        <EditorialSplit key={block.heading} {...block} />
      ))}
      <PressQuoteRow quotes={pressQuotes} />
      <TestimonialCarousel heading={testimonialsHeading} testimonials={testimonials} />
      {closingBanner ? <FullBleedBanner {...closingBanner} /> : null}
      {/* TODO(post-v1): email-capture tail block + newsletter modal
          (adjudication rows 8–9) — footer slot reserved in SiteFooter. */}
    </div>
  );
}
