// CORE — do not edit in forks.
// Generic content/marketing page skeleton (spec §4) — hero followed by a
// JSON-driven section stack (CONFIG-SLOT: same model as landing.json).
// Sections render in author order; unknown kinds are impossible by type.
// The nomination/contact form is OUT-OF-SCOPE (ChatDaddy channel).
import type { EditorialSplitProps } from "../home/EditorialSplit";
import type { FullBleedBannerProps } from "../home/FullBleedBanner";
import type { HeroBannerProps } from "../home/HeroBanner";
import type { IconPillarsProps } from "../content/IconPillars";
import type { QuoteBlockProps } from "../content/QuoteBlock";
import type { StepCarouselProps } from "../content/StepCarousel";

import { EditorialSplit, FullBleedBanner, HeroBanner } from "../home";
import { IconPillars, QuoteBlock, StepCarousel } from "../content";

/** Discriminated union of content-page sections (spec §4.1 stack). */
export type ContentSection =
  | ({ kind: "editorialSplit" } & EditorialSplitProps)
  | ({ kind: "iconPillars" } & IconPillarsProps)
  | ({ kind: "stepCarousel" } & StepCarouselProps)
  | ({ kind: "quoteBlock" } & QuoteBlockProps)
  | ({ kind: "fullBleedBanner" } & FullBleedBannerProps);

export interface ContentPageTemplateProps {
  hero: HeroBannerProps;
  sections: ContentSection[];
}

function renderSection(section: ContentSection, index: number) {
  const key = `${section.kind}-${index}`;
  switch (section.kind) {
    case "editorialSplit":
      return <EditorialSplit key={key} {...section} />;
    case "iconPillars":
      return <IconPillars key={key} {...section} />;
    case "stepCarousel":
      return <StepCarousel key={key} {...section} />;
    case "quoteBlock":
      return <QuoteBlock key={key} {...section} />;
    case "fullBleedBanner":
      return <FullBleedBanner key={key} {...section} />;
  }
}

export function ContentPageTemplate({ hero, sections }: ContentPageTemplateProps) {
  return (
    <div className="flex flex-col">
      <HeroBanner {...hero} />
      {/* TODO(M4-R3): map validated content JSON (landing/page schemas in
          src/lib/content) into this section stack in the route layer. */}
      {sections.map(renderSection)}
    </div>
  );
}
