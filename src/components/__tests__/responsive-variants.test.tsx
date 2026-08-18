// M4-R4 — responsive variant pairs.
//
// Every breakpoint switch in this baseline is CSS-only (R3 report): both
// variants are always in the markup and Tailwind decides which one paints.
// There is no DOM (and no browser) in this test environment, so these tests
// assert exactly what is assertable — that both members of each variant pair
// render, and that each carries its expected responsive class token. Which
// variant a 390px viewport actually shows is browser-only evidence and stays
// with the R3 screenshot set.
//
// Same reasoning for `motion-reduce:` — the class is asserted, the media
// query's effect is not.
import { describe, expect, it } from "vitest";

import { CategoryChipRow, SiteFooter, SiteHeader } from "../layout";
import { EditorialSplit, HeroBanner, PressQuoteRow, ValuePropStrip } from "../home";
import { ProductCard, ProductGrid } from "../plp";
import { ProductGallery } from "../pdp";
import { AccordionSection, DrawerShell } from "../primitives";

import { countOccurrences, renderHtml } from "./helpers";

describe("PLP grid — 2 / 3 / 4 column density matrix", () => {
  it("carries every column token on one grid element", () => {
    const html = renderHtml(<ProductGrid>{null}</ProductGrid>);
    expect(html).toContain("grid grid-cols-2 gap-brand p-brand lg:grid-cols-3 xl:grid-cols-4");
  });
});

describe("footer — desktop columns and mobile accordion are both in the markup", () => {
  const groups = [
    { title: "Zzone", links: [{ label: "Zzlink1", href: "/1" }] },
    { title: "Zztwo", links: [{ label: "Zzlink2", href: "/2" }] },
  ];

  it("renders the column variant with `hidden lg:grid` and the accordion with `lg:hidden`", () => {
    const html = renderHtml(<SiteFooter groups={groups} social={[]} legalLinks={[]} />);
    expect(html).toContain("hidden gap-brand p-brand lg:grid lg:grid-cols-4");
    expect(html).toContain('class="px-brand lg:hidden"');
    // The group title appears in the desktop variant twice (nav label + the
    // column heading) and once more as the accordion trigger.
    expect(countOccurrences(html, "Zzone")).toBe(3);
    // A link appears once per variant.
    expect(countOccurrences(html, "Zzlink2")).toBe(2);
    // The accordion variant contributes one disclosure button per group.
    expect(countOccurrences(html, 'aria-expanded="false"')).toBe(2);
  });
});

describe("header — hamburger and desktop nav row are both in the markup", () => {
  const navItems = [{ label: "Zznav", href: "/zznav" }];

  it("renders a `lg:hidden` hamburger and a `hidden lg:flex` primary nav", () => {
    const html = renderHtml(<SiteHeader storeName="Zzstore" homeHref="/" navItems={navItems} />);
    expect(html).toContain('aria-label="Open menu"');
    expect(html).toContain('class="px-2 text-xl lg:hidden"');
    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain("hidden justify-center gap-brand px-brand lg:flex");
  });

  it("falls back to a text wordmark when the fork ships no logo asset", () => {
    const html = renderHtml(<SiteHeader storeName="Zzstore" homeHref="/" navItems={[]} />);
    expect(html).toContain("Zzstore");
    expect(html).not.toContain("<img");
  });

  it("renders the logo image instead of the wordmark when one is configured", () => {
    const html = renderHtml(
      <SiteHeader
        logo={{ src: "/zzlogo.svg", alt: "Zzalt", width: 120, height: 30 }}
        storeName="Zzstore"
        homeHref="/"
        navItems={[]}
      />,
    );
    expect(html).toContain("<img");
    expect(html).toContain('alt="Zzalt"');
    expect(html).not.toContain(">Zzstore<");
  });

  it("starts in the expanded (un-condensed) state before any scroll", () => {
    // Initial state only: the condensed toggle is a scroll listener and is
    // browser-only under this harness (see the round report, coverage gaps).
    const html = renderHtml(<SiteHeader storeName="Zzstore" homeHref="/" navItems={[]} />);
    expect(html).toContain("py-3");
    expect(html).not.toContain("py-1.5");
  });
});

describe("CategoryChipRow — mobile/tablet only", () => {
  it("carries the `lg:hidden` token and renders one chip per category", () => {
    const html = renderHtml(<CategoryChipRow categories={[{ label: "Zzchip", href: "/zzchip" }]} />);
    expect(html).toContain("overflow-x-auto px-brand py-2 lg:hidden");
    expect(html).toContain('href="/zzchip"');
  });
});

describe("PDP gallery — thumb rail and swipe track are both in the markup", () => {
  const media = [
    { src: "/a.svg", alt: "Zza" },
    { src: "/b.svg", alt: "Zzb" },
  ];

  it("renders a `lg:flex` desktop rail and a `lg:hidden` mobile swipe track", () => {
    const html = renderHtml(<ProductGallery media={media} />);
    expect(html).toContain('class="hidden gap-brand lg:flex"');
    expect(html).toContain('class="lg:hidden"');
    expect(html).toContain("snap-x snap-mandatory overflow-x-auto");
    // Each image appears in both variants (thumb + swipe slide) plus the
    // React 19 SSR image preload link; the active one additionally fills the
    // desktop stage.
    expect(countOccurrences(html, "/a.svg")).toBe(4);
    expect(countOccurrences(html, "/b.svg")).toBe(3);
  });

  it("renders the mobile progress line only for multi-image galleries", () => {
    expect(renderHtml(<ProductGallery media={media} />)).toContain('aria-live="polite"');
    expect(renderHtml(<ProductGallery media={[media[0]]} />)).not.toContain('aria-live="polite"');
  });

  it("renders a neutral placeholder box when the product has no media", () => {
    const html = renderHtml(<ProductGallery media={[]} />);
    expect(html).toBe('<div class="aspect-square rounded-brand bg-neutral-100" aria-hidden="true"></div>');
  });

  it("marks the first thumb as the active stage before any interaction", () => {
    const html = renderHtml(<ProductGallery media={media} />);
    expect(html).toContain('aria-label="Show image 1: Zza" aria-current="true"');
    expect(html).toContain('aria-label="Show image 2: Zzb" class=');
    expect(countOccurrences(html, 'aria-current="true"')).toBe(1);
    // Stage shows the active image with its real alt text (thumbs use alt="").
    expect(html).toContain('<img src="/a.svg" alt="Zza"');
  });
});

describe("home sections — variant tokens", () => {
  it("ValuePropStrip ships both the md grid and the sub-md accordion", () => {
    const html = renderHtml(<ValuePropStrip items={[{ title: "Zzt", body: "Zzb" }]} />);
    expect(html).toContain("hidden gap-brand md:grid md:grid-cols-4");
    expect(html).toContain('class="md:hidden"');
  });

  it("PressQuoteRow uses one scroll-snap list that centers from md up", () => {
    const html = renderHtml(<PressQuoteRow quotes={[{ outlet: "Zzo", quote: "Zzq" }]} />);
    expect(html).toContain(
      "flex snap-x snap-mandatory gap-brand overflow-x-auto md:justify-center md:overflow-visible",
    );
  });

  it("EditorialSplit stacks below md and flips only from md up", () => {
    const html = renderHtml(<EditorialSplit heading="Zzh" body="Zzb" mediaSide="right" />);
    expect(html).toContain("flex flex-col gap-brand p-brand md:flex-row md:flex-row-reverse");
  });

  it("HeroBanner art-directs its crop with responsive aspect tokens", () => {
    const html = renderHtml(<HeroBanner title="Zzhero" />);
    expect(html).toContain("aspect-[3/4]");
    expect(html).toContain("sm:aspect-[16/9]");
    expect(html).toContain("lg:aspect-[21/9]");
  });
});

describe("reduced motion — every animated surface carries motion-reduce", () => {
  // The media query itself is browser-only; the class is the contract.
  it.each([
    ["AccordionSection panel", renderHtml(<AccordionSection title="Zzt">Zzbody</AccordionSection>)],
    [
      "DrawerShell backdrop + panel",
      renderHtml(
        <DrawerShell open onClose={() => {}} title="Zzt">
          Zzbody
        </DrawerShell>,
      ),
    ],
    [
      "ProductCard image",
      renderHtml(
        <ProductCard href="/z" name="Zzn" priceLabel="Zzp" image={{ src: "/z.svg", alt: "Zza" }} />,
      ),
    ],
    ["SiteHeader chrome", renderHtml(<SiteHeader storeName="Zzs" homeHref="/" navItems={[]} />)],
    ["ProductGallery stage", renderHtml(<ProductGallery media={[{ src: "/a.svg", alt: "Zza" }]} />)],
  ])("%s opts out of transitions under prefers-reduced-motion", (_label, html) => {
    expect(html).toContain("motion-reduce:transition-none");
  });

  it("DrawerShell applies motion-reduce to both the backdrop and the panel", () => {
    const html = renderHtml(
      <DrawerShell open onClose={() => {}} title="Zzt">
        Zzbody
      </DrawerShell>,
    );
    expect(countOccurrences(html, "motion-reduce:transition-none")).toBe(2);
  });
});
