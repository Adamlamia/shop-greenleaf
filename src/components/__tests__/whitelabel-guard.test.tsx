// M4-R4 — the white-label leak guard.
//
// A CORE component may only render what the fork's config/content gave it.
// This suite renders HomeTemplate against a fixture of nonsense tokens and
// asserts that EVERY word in the output came from the fixture. Any future
// hardcoded headline, brand name, or placeholder sentence added to a home
// section fails here, named explicitly in the diff.
import { describe, expect, it } from "vitest";

import { HomeTemplate, type HomeTemplateProps } from "../pages";
import { ProductCard } from "../plp";

import { copyTokens, renderHtml, visibleText } from "./helpers";

/** The absolute minimum a fork must supply: a hero title. Every other slot
 *  is empty, so the page should be the hero and nothing else. */
const minimalProps: HomeTemplateProps = {
  hero: { title: "Zzhero" },
  valueProps: [],
  categories: [],
  featuredHeading: "Zzfeatured",
  featuredCards: null,
  featuredCount: 0,
  editorialBlocks: [],
  pressQuotes: [],
  testimonials: [],
};

/** Fully populated — one entry per slot, all copy from this fixture. */
const populatedProps: HomeTemplateProps = {
  hero: {
    image: { src: "/zzhero.svg", alt: "Zzheroalt" },
    eyebrow: "Zzeyebrow",
    title: "Zzhero",
    subtitle: "Zzsubtitle",
    cta: { label: "Zzcta", href: "/zzcta" },
    secondaryCta: { label: "Zzsecondary", href: "/zzsecondary" },
  },
  valueProps: [{ title: "Zzvptitle", body: "Zzvpbody" }],
  valuePropsHeading: "Zzvpheading",
  categories: [{ label: "Zzcategory", href: "/zzcategory" }],
  categoriesHeading: "Zzcatheading",
  featuredHeading: "Zzfeatured",
  featuredCards: <ProductCard href="/zzproduct" name="Zzproduct" priceLabel="Zzprice" />,
  featuredCount: 1,
  textSections: [{ heading: "Zztextheading", body: "Zztextbody" }],
  editorialBlocks: [{ heading: "Zzedheading", body: "Zzedbody", mediaSide: "left" }],
  pressQuotes: [{ outlet: "Zzoutlet", quote: "Zzpressquote" }],
  testimonials: [{ quote: "Zztestimonial", name: "Zzreviewer" }],
  testimonialsHeading: "Zztestheading",
  closingBanner: { headline: "Zzbanner", cta: { label: "Zzbannercta", href: "/zzbanner" } },
};

/** Copy the fixtures authorize, enumerated explicitly (never derived from
 *  the props object — a derived allow-list would silently widen whenever a
 *  new prop appears, which is exactly the leak this guard exists to catch). */
const MINIMAL_COPY = "Zzhero";
const POPULATED_COPY = [
  "Zzeyebrow Zzhero Zzsubtitle Zzcta Zzsecondary",
  "Zzvpheading Zzvptitle Zzvpbody",
  "Zzcatheading Zzcategory",
  "Zzfeatured Zzproduct Zzprice",
  "Zztextheading Zztextbody",
  "Zzedheading Zzedbody",
  "Zzoutlet Zzpressquote",
  "Zztestheading Zztestimonial Zzreviewer",
  "Zzbanner Zzbannercta",
].join(" ");

/** Every letter-word the given copy authorizes, lowercased. */
function allowedTokens(...strings: string[]): Set<string> {
  const tokens = new Set<string>();
  for (const value of strings) {
    for (const word of value.match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? []) {
      tokens.add(word.toLowerCase());
    }
  }
  return tokens;
}

describe("HomeTemplate — a minimal config produces a minimal page", () => {
  it("renders the hero and nothing else", () => {
    expect(visibleText(<HomeTemplate {...minimalProps} />)).toBe("Zzhero");
  });

  it("omits every empty section (no headings without content)", () => {
    const html = renderHtml(<HomeTemplate {...minimalProps} />);
    // featuredHeading is supplied but must not render with zero cards.
    expect(html).not.toContain("Zzfeatured");
    expect(html).not.toContain("<h2");
    expect(html).not.toContain("<blockquote");
    expect(html).not.toContain("<img");
  });
});

describe("HomeTemplate — no copy that the fixture did not provide", () => {
  it("renders only fixture words when every slot is populated", () => {
    const fixtureWords = allowedTokens(POPULATED_COPY);
    const leaked = copyTokens(<HomeTemplate {...populatedProps} />).filter(
      (token) => !fixtureWords.has(token),
    );

    expect(leaked).toEqual([]);
  });

  it("renders only fixture words for a minimal config too", () => {
    const fixtureWords = allowedTokens(MINIMAL_COPY);
    const leaked = copyTokens(<HomeTemplate {...minimalProps} />).filter(
      (token) => !fixtureWords.has(token),
    );
    expect(leaked).toEqual([]);
  });

  it("adds exactly the documented degraded-state copy when the catalog is unavailable", () => {
    const node = <HomeTemplate {...minimalProps} featuredUnavailable />;
    // Template-owned copy — the ONLY strings a CORE component is allowed to
    // author, because they describe a state no fork config can express.
    expect(visibleText(node)).toBe("Zzhero Catalog temporarily unavailable Please check back shortly.");

    const allowed = allowedTokens(
      MINIMAL_COPY,
      "Catalog temporarily unavailable Please check back shortly",
    );
    const leaked = copyTokens(node).filter((token) => !allowed.has(token));
    expect(leaked).toEqual([]);
  });

  it("suppresses the featured rail entirely while degraded, even with cards", () => {
    const html = renderHtml(
      <HomeTemplate
        {...populatedProps}
        featuredUnavailable
      />,
    );
    expect(html).toContain("Catalog temporarily unavailable");
    expect(html).not.toContain("Zzproduct");
    expect(html).not.toContain("Zzfeatured");
  });
});
