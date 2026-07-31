// M4-R4 — render contracts: the white-label guarantees.
//
// Two properties per optional-slot section:
//   (a) absent/empty slot → the documented empty state (almost always
//       nothing at all, so a fork that ships no data gets no dead chrome);
//   (b) populated slot → ONLY the fixture's data reaches the markup — no
//       brand names, no demo copy, no placeholder text baked into CORE.
//
// Rendering is server-side static markup (see ./helpers.ts for why), so
// these assertions describe the initial, prop-determined state.
import { describe, expect, it } from "vitest";

import {
  AnnouncementBar,
  CategoryChipRow,
  ChatWidgetSlot,
  SiteFooter,
} from "../layout";
import {
  EditorialSplit,
  FullBleedBanner,
  PressQuoteRow,
  ProductRailSection,
  TestimonialCarousel,
  ValuePropStrip,
} from "../home";
import { IconPillars, QuoteBlock, StepCarousel } from "../content";
import { FilterPanelSlot } from "../plp";
import { Breadcrumbs, ProductAccordions, SwatchGroup, TrustBadgeRow } from "../pdp";

import { DEMO_COPY_LEAKS, FIXTURE, renderHtml, visibleText } from "./helpers";

describe("empty-slot guarantees — a fork that supplies no data gets no chrome", () => {
  it("AnnouncementBar renders nothing without a message or utility links", () => {
    expect(renderHtml(<AnnouncementBar utilityLinks={[]} />)).toBe("");
  });

  it("AnnouncementBar renders the bar for a message alone (no utility nav)", () => {
    const html = renderHtml(<AnnouncementBar message="Zzmsg" utilityLinks={[]} />);
    expect(html).toContain("Zzmsg");
    expect(html).not.toContain('aria-label="Utility"');
  });

  it("AnnouncementBar renders the bar for utility links alone (no message text)", () => {
    const html = renderHtml(<AnnouncementBar utilityLinks={[FIXTURE.link]} />);
    expect(html).toContain('aria-label="Utility"');
    expect(visibleText(<AnnouncementBar utilityLinks={[FIXTURE.link]} />)).toBe("Zzlink");
  });

  it("ValuePropStrip renders nothing for an empty item list", () => {
    expect(renderHtml(<ValuePropStrip items={[]} />)).toBe("");
    // …and the heading alone is not enough to force an empty section.
    expect(renderHtml(<ValuePropStrip heading="Zzheading" items={[]} />)).toBe("");
  });

  it("PressQuoteRow renders nothing for an empty quote list", () => {
    expect(renderHtml(<PressQuoteRow quotes={[]} />)).toBe("");
  });

  it("TestimonialCarousel renders nothing for an empty testimonial list", () => {
    expect(renderHtml(<TestimonialCarousel testimonials={[]} />)).toBe("");
    expect(renderHtml(<TestimonialCarousel heading="Zzheading" testimonials={[]} />)).toBe("");
  });

  it("ProductRailSection renders nothing when the rail has no slides", () => {
    expect(renderHtml(<ProductRailSection heading="Zzrail" slideCount={0}>{null}</ProductRailSection>)).toBe("");
  });

  it("CategoryChipRow renders nothing without categories", () => {
    expect(renderHtml(<CategoryChipRow categories={[]} />)).toBe("");
  });

  it("Breadcrumbs renders nothing for an empty trail", () => {
    expect(renderHtml(<Breadcrumbs trail={[]} />)).toBe("");
  });

  it("ProductAccordions renders nothing without sections", () => {
    expect(renderHtml(<ProductAccordions sections={[]} />)).toBe("");
  });

  it("TrustBadgeRow renders nothing without badges", () => {
    expect(renderHtml(<TrustBadgeRow badges={[]} />)).toBe("");
  });

  it("SwatchGroup renders nothing without options (single-SKU products)", () => {
    expect(renderHtml(<SwatchGroup options={[]} />)).toBe("");
    expect(renderHtml(<SwatchGroup label="Zzlabel" options={[]} />)).toBe("");
  });

  it("IconPillars renders nothing without items", () => {
    expect(renderHtml(<IconPillars items={[]} />)).toBe("");
  });

  it("StepCarousel renders nothing without steps", () => {
    expect(renderHtml(<StepCarousel steps={[]} />)).toBe("");
  });

  it("FilterPanelSlot renders nothing — the facet model is deferred", () => {
    // Documented empty state: a reserved mount point, never markup.
    expect(renderHtml(<FilterPanelSlot />)).toBe("");
  });

  it("EditorialSplit without image/eyebrow/cta renders copy only", () => {
    const node = <EditorialSplit heading="Zzhead" body="Zzbody" mediaSide="left" />;
    const html = renderHtml(node);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<a ");
    expect(visibleText(node)).toBe("Zzhead Zzbody");
  });

  it("FullBleedBanner without image/cta renders the headline only", () => {
    const node = <FullBleedBanner headline="Zzheadline" />;
    const html = renderHtml(node);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<a ");
    expect(visibleText(node)).toBe("Zzheadline");
  });

  it("QuoteBlock without photo/attribution renders the quote only", () => {
    const node = <QuoteBlock quote="Zzquote" />;
    expect(renderHtml(node)).not.toContain("<img");
    expect(visibleText(node)).toBe("“Zzquote”");
  });
});

describe("footer slots — groups, social, and legal each collapse independently", () => {
  it("renders no link groups, no social list, and no legal links when all slots are empty", () => {
    const node = <SiteFooter groups={[]} social={[]} legalLinks={[]} />;
    const html = renderHtml(node);
    expect(html).not.toContain("<nav");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<ul");
    // The shell itself still renders (it owns the layout position)…
    expect(html).toContain("<footer");
    // …but carries no copy of its own.
    expect(visibleText(node)).toBe("");
  });

  it("renders a group in BOTH the desktop column and the mobile accordion", () => {
    const node = (
      <SiteFooter
        groups={[{ title: "Zzgroup", links: [FIXTURE.link] }]}
        social={[]}
        legalLinks={[]}
      />
    );
    const html = renderHtml(node);
    // CSS-only breakpoint switch: both variants are always in the markup
    // (columns hidden lg:grid, accordion lg:hidden) — assert structure, not
    // visibility.
    expect(html).toContain('aria-label="Zzgroup"');
    expect(html).toContain("hidden gap-brand p-brand lg:grid lg:grid-cols-4");
    expect(html).toContain("px-brand lg:hidden");
    expect(html.split("Zzlink").length - 1).toBe(2);
  });

  it("renders social links only when the social slot has entries", () => {
    const withoutSocial = renderHtml(<SiteFooter groups={[]} social={[]} legalLinks={[]} />);
    expect(withoutSocial).not.toContain("aria-label=");

    const withSocial = renderHtml(
      <SiteFooter groups={[]} social={[{ network: "Zznet", href: "/zznet" }]} legalLinks={[]} />,
    );
    expect(withSocial).toContain('aria-label="Zznet"');
    expect(withSocial).toContain('href="/zznet"');
  });

  it("falls back to the network name as text when no glyph matches", () => {
    const node = <SiteFooter groups={[]} social={[{ network: "Zznet", href: "/zznet" }]} legalLinks={[]} />;
    expect(renderHtml(node)).not.toContain("<svg");
    expect(visibleText(node)).toBe("Zznet");
  });

  it("renders a known-network glyph instead of text", () => {
    const node = (
      <SiteFooter groups={[]} social={[{ network: "Facebook", href: "/fb" }]} legalLinks={[]} />
    );
    expect(renderHtml(node)).toContain("<svg");
    expect(visibleText(node)).toBe("");
  });

  it("renders legal links, phone, and legal text only when provided", () => {
    const bare = renderHtml(<SiteFooter groups={[]} social={[]} legalLinks={[]} />);
    expect(bare).not.toContain("☎");

    const full = <SiteFooter groups={[]} social={[]} legalLinks={[FIXTURE.link]} phone="000" legalText="Zzlegal" />;
    expect(visibleText(full)).toBe("Zzlink ☎ 000 Zzlegal");
  });
});

describe("ChatWidgetSlot — config gating (M4-R4 requirement 4)", () => {
  // Since the M4-R5 defect (d) fix, supportSchema rejects `enabled: true`
  // with no widgetId, and store.config.ts ships `enabled: false`. The
  // component keeps the same guard as defense-in-depth: no widget id → no
  // mount point, no embed — regardless of what the props claim.
  it("renders nothing when enabled without a widgetId (defense-in-depth)", () => {
    expect(renderHtml(<ChatWidgetSlot enabled />)).toBe("");
  });

  it("renders nothing when disabled, with or without a widgetId", () => {
    expect(renderHtml(<ChatWidgetSlot enabled={false} />)).toBe("");
    expect(renderHtml(<ChatWidgetSlot enabled={false} widgetId="zzid" />)).toBe("");
  });

  it("renders the mount point only when enabled AND a widgetId is present", () => {
    const html = renderHtml(<ChatWidgetSlot enabled widgetId="zzid" />);
    expect(html).toContain('id="chatdaddy-widget-slot"');
    expect(html).toContain('data-widget-id="zzid"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("never emits the embed script in server markup (injection is post-hydration)", () => {
    expect(renderHtml(<ChatWidgetSlot enabled widgetId="zzid" />)).not.toContain("<script");
    expect(renderHtml(<ChatWidgetSlot enabled widgetId="zzid" />)).not.toContain("chatdaddy.tech");
  });
});

describe("populated slots render only the provided data", () => {
  it("ValuePropStrip renders each item once per breakpoint variant and no extra copy", () => {
    const node = (
      <ValuePropStrip
        heading="Zzheading"
        items={[{ title: "Zztitle", body: "Zzbody", icon: FIXTURE.image, link: FIXTURE.link }]}
      />
    );
    const html = renderHtml(node);
    // Grid variant (md:grid) + accordion variant (md:hidden) both present.
    expect(html).toContain("hidden gap-brand md:grid md:grid-cols-4");
    expect(html).toContain("md:hidden");
    expect(html.split("Zzbody").length - 1).toBe(2);
    expect(html).toContain('src="/zzimg.svg"');
    expect(html).toContain('alt="Zzalt"');
    // Copy is fixture-only: heading + (title, body, link) × 2 variants.
    expect(visibleText(node)).toBe("Zzheading Zztitle Zzbody Zzlink Zztitle + Zzbody Zzlink");
  });

  it("PressQuoteRow renders outlet + quote and nothing else", () => {
    const node = <PressQuoteRow quotes={[{ outlet: "Zzoutlet", quote: "Zzquote" }]} />;
    expect(visibleText(node)).toBe("Zzoutlet “Zzquote”");
  });

  it("TestimonialCarousel renders a rating label only when a rating exists", () => {
    const withRating = renderHtml(
      <TestimonialCarousel testimonials={[{ quote: "Zzq", name: "Zzname", rating: 4 }]} />,
    );
    expect(withRating).toContain('aria-label="4 out of 5 stars"');
    expect(withRating).toContain("★★★★☆");

    const withoutRating = renderHtml(
      <TestimonialCarousel testimonials={[{ quote: "Zzq", name: "Zzname" }]} />,
    );
    expect(withoutRating).not.toContain("out of 5 stars");
    expect(withoutRating).not.toContain("★");
  });

  it("TestimonialCarousel appends a product label only when provided", () => {
    const bare = <TestimonialCarousel testimonials={[{ quote: "Zzq", name: "Zzname" }]} />;
    expect(visibleText(bare)).toBe("“Zzq” Zzname");

    const labelled = (
      <TestimonialCarousel testimonials={[{ quote: "Zzq", name: "Zzname", productLabel: "Zzprod" }]} />
    );
    expect(visibleText(labelled)).toBe("“Zzq” Zzname — Zzprod");
  });

  it("EditorialSplit flips the column order from mediaSide alone", () => {
    const left = renderHtml(<EditorialSplit heading="Zzh" body="Zzb" mediaSide="left" />);
    const right = renderHtml(<EditorialSplit heading="Zzh" body="Zzb" mediaSide="right" />);
    expect(left).toContain("md:flex-row");
    expect(left).not.toContain("md:flex-row-reverse");
    expect(right).toContain("md:flex-row-reverse");
  });

  it("no section leaks demo-config or reference-teardown copy", () => {
    const rendered = [
      renderHtml(<AnnouncementBar message="Zzmsg" utilityLinks={[FIXTURE.link]} />),
      renderHtml(<ValuePropStrip heading="Zzh" items={[{ title: "Zzt", body: "Zzb" }]} />),
      renderHtml(<PressQuoteRow quotes={[{ outlet: "Zzo", quote: "Zzq" }]} />),
      renderHtml(<TestimonialCarousel testimonials={[{ quote: "Zzq", name: "Zzn" }]} />),
      renderHtml(<EditorialSplit heading="Zzh" body="Zzb" mediaSide="left" />),
      renderHtml(<FullBleedBanner headline="Zzhl" />),
      renderHtml(<IconPillars items={[{ title: "Zzt", body: "Zzb" }]} />),
      renderHtml(<QuoteBlock quote="Zzq" />),
      renderHtml(
        <SiteFooter
          groups={[{ title: "Zzg", links: [FIXTURE.link] }]}
          social={[{ network: "Zznet", href: "/zznet" }]}
          legalLinks={[FIXTURE.link]}
        />,
      ),
    ].join("\n");

    for (const leak of DEMO_COPY_LEAKS) {
      expect(rendered.toLowerCase()).not.toContain(leak.toLowerCase());
    }
  });
});
