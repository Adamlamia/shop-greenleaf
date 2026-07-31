// CORE — do not edit in forks.
// Homepage skeleton (spec §2.1) — presentational composition of the home
// sections in reference order: hero → value props → category slider →
// product rail → editorial splits → press quotes → testimonials →
// full-bleed banner. Every section is optional-by-data: absent props (or
// empty arrays) collapse the section. Route integration is R3 — the
// existing src/app/page.tsx is NOT rewired yet.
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
  /** Category slider cards (from catalog categories — wired in R3). */
  categories: CategoryCardProps[];
  categoriesHeading?: string;
  /** Featured-product rail (adjudication row 6). */
  featuredHeading: string;
  featuredCards: ReactNode;
  featuredCount: number;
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
      {featuredCount > 0 ? (
        <ProductRailSection heading={featuredHeading} slideCount={featuredCount}>
          {featuredCards}
        </ProductRailSection>
      ) : null}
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
