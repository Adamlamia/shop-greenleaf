// CORE — do not edit in forks.
// Generic content page (M4-R3) — maps the validated content/pages/about.json
// stack into the ContentPageTemplate. Copy and imagery are entirely
// fork-authored; this route only resolves image file names to URLs.
import type { Metadata } from "next";

import { ContentPageTemplate, type ContentSection } from "@/components/pages";
import type { TemplateImage } from "@/components/types";
import { contentImageUrl, getContentPage, type ContentPageContent } from "@/lib/content";

// ISR: content changes arrive via redeploys — same posture as the landing.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "About",
};

function toImage(file: string | undefined): TemplateImage | undefined {
  return file ? { src: contentImageUrl(file), alt: "" } : undefined;
}

function toSection(section: ContentPageContent["sections"][number]): ContentSection {
  switch (section.kind) {
    case "editorialSplit":
      return {
        kind: "editorialSplit",
        image: toImage(section.image),
        eyebrow: section.eyebrow,
        heading: section.heading,
        body: section.body,
        cta:
          section.ctaLabel && section.ctaHref
            ? { label: section.ctaLabel, href: section.ctaHref }
            : undefined,
        mediaSide: section.mediaSide ?? "left",
      };
    case "iconPillars":
      return {
        kind: "iconPillars",
        heading: section.heading,
        items: section.items.map((item) => ({
          icon: toImage(item.icon),
          title: item.title,
          body: item.body,
        })),
      };
    case "stepCarousel":
      return {
        kind: "stepCarousel",
        heading: section.heading,
        steps: section.steps.map((step) => ({
          image: toImage(step.image),
          label: step.label,
          body: step.body,
        })),
      };
    case "quoteBlock":
      return {
        kind: "quoteBlock",
        photo: toImage(section.photo),
        quote: section.quote,
        attribution: section.attribution,
      };
    case "fullBleedBanner":
      return {
        kind: "fullBleedBanner",
        image: toImage(section.image),
        headline: section.headline,
        cta:
          section.ctaLabel && section.ctaHref
            ? { label: section.ctaLabel, href: section.ctaHref }
            : undefined,
      };
  }
}

export default async function AboutPage() {
  const content = await getContentPage("about.json");

  return (
    <ContentPageTemplate
      hero={{
        eyebrow: content.hero.eyebrow,
        title: content.hero.title,
        subtitle: content.hero.subtitle,
        cta:
          content.hero.ctaLabel && content.hero.ctaHref
            ? { label: content.hero.ctaLabel, href: content.hero.ctaHref }
            : undefined,
        image: toImage(content.hero.image),
      }}
      sections={content.sections.map(toSection)}
    />
  );
}
