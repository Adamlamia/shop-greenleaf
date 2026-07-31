// M4-R4 — page template states.
//
// The R3 report proved the degraded catalog path only by building the app
// with the database down. These tests pin the template-owned states as unit
// contracts: unavailable, empty-but-healthy, and populated, for each of the
// three catalog-backed templates, plus the content-page section stack.
import { describe, expect, it, vi } from "vitest";

// CatalogListingTemplate mounts the client FilterToolbar, whose router hooks
// must be stubbed at the boundary (no app router outside a request).
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/zzcatalog",
}));

import {
  CatalogListingTemplate,
  ContentPageTemplate,
  ProductDetailTemplate,
  type CatalogListingTemplateProps,
  type ContentSection,
} from "..";
import { ProductCard } from "../../plp";

import { countOccurrences, renderHtml, visibleText } from "../../__tests__/helpers";

const DEGRADED_COPY = "Catalog temporarily unavailable Please check back shortly.";

const listingProps: CatalogListingTemplateProps = {
  header: { title: "Zzcatalog" },
  toolbar: { itemCount: 0, sortOptions: [{ value: "newest", label: "Zznewest" }] },
  productCards: null,
  pagination: { pageCount: 1, currentPage: 1, pageHref: (page) => `/zz?page=${page}` },
};

describe("CatalogListingTemplate — unavailable state", () => {
  it("replaces the whole listing with the catalog-down notice", () => {
    const node = <CatalogListingTemplate {...listingProps} unavailable />;
    expect(visibleText(node)).toBe(`Zzcatalog ${DEGRADED_COPY}`);
    const html = renderHtml(node);
    // No toolbar, no grid, no pagination while degraded.
    expect(html).not.toContain("<select");
    expect(html).not.toContain("grid-cols-2");
    expect(html).not.toContain('aria-label="Pagination"');
  });

  it("keeps the page heading so the route still has an H1", () => {
    const html = renderHtml(<CatalogListingTemplate {...listingProps} unavailable />);
    expect(html).toContain("<h1");
    expect(html).toContain("Zzcatalog");
  });

  it("ignores product cards it was handed while degraded", () => {
    const html = renderHtml(
      <CatalogListingTemplate
        {...listingProps}
        toolbar={{ ...listingProps.toolbar, itemCount: 3 }}
        productCards={<ProductCard href="/zzp" name="Zzproduct" priceLabel="Zzprice" />}
        unavailable
      />,
    );
    expect(html).not.toContain("Zzproduct");
    expect(html).toContain("Catalog temporarily unavailable");
  });
});

describe("CatalogListingTemplate — empty but healthy catalog", () => {
  it("shows the empty-state band instead of the grid", () => {
    const node = <CatalogListingTemplate {...listingProps} />;
    const html = renderHtml(node);
    expect(html).toContain("Nothing here yet — check back soon.");
    expect(html).not.toContain("grid-cols-2");
    // Distinct from the degraded state — this catalog is reachable.
    expect(html).not.toContain("Catalog temporarily unavailable");
  });

  it("still renders the toolbar so the sort control stays available", () => {
    const html = renderHtml(<CatalogListingTemplate {...listingProps} />);
    expect(html).toContain('id="plp-sort"');
    expect(html).toContain("0 items");
  });

  it("hides pagination for a single page of results", () => {
    const html = renderHtml(<CatalogListingTemplate {...listingProps} />);
    expect(html).not.toContain('aria-label="Pagination"');
  });
});

describe("CatalogListingTemplate — populated catalog", () => {
  const populated = (
    <CatalogListingTemplate
      {...listingProps}
      toolbar={{ ...listingProps.toolbar, itemCount: 2 }}
      productCards={
        <>
          <ProductCard href="/zz1" name="Zzone" priceLabel="Zzprice1" />
          <ProductCard href="/zz2" name="Zztwo" priceLabel="Zzprice2" />
        </>
      }
      pagination={{ pageCount: 3, currentPage: 2, pageHref: (page) => `/zz?page=${page}` }}
    />
  );

  it("renders the grid, the cards, and the pagination", () => {
    const html = renderHtml(populated);
    expect(html).toContain("grid grid-cols-2");
    expect(html).toContain("Zzone");
    expect(html).toContain("Zztwo");
    expect(html).toContain('aria-label="Pagination"');
    expect(html).not.toContain("Nothing here yet");
  });

  it("renders the reserved facet slot as nothing at all", () => {
    const html = renderHtml(populated);
    expect(html).not.toContain("aside");
    expect(countOccurrences(html, "<select")).toBe(1);
  });

  it("appends the SEO tail only when the fork supplies one", () => {
    expect(renderHtml(populated)).not.toContain("Zzseo");
    const withTail = renderHtml(
      <CatalogListingTemplate
        {...listingProps}
        toolbar={{ ...listingProps.toolbar, itemCount: 1 }}
        seoTail={<p>Zzseo</p>}
      />,
    );
    expect(withTail).toContain("Zzseo");
  });
});

describe("ProductDetailTemplate — unavailable state", () => {
  it("renders only the catalog-down notice (no product data required)", () => {
    const node = <ProductDetailTemplate unavailable />;
    expect(visibleText(node)).toBe(DEGRADED_COPY);
    expect(renderHtml(node)).not.toContain("<h1");
  });
});

describe("ProductDetailTemplate — populated product", () => {
  const detail = (
    <ProductDetailTemplate
      breadcrumbs={{ trail: [{ label: "Zzhome", href: "/" }, { label: "Zzproduct", href: "/zzp" }] }}
      gallery={{ media: [{ src: "/a.svg", alt: "Zzalt" }] }}
      buyBox={{
        title: "Zzproduct",
        priceLabel: "Zzprice",
        swatches: [],
        ctaSlot: null,
        trustBadges: [],
      }}
      accordions={{ sections: [{ title: "Zzdetails", body: "Zzbody" }] }}
    />
  );

  it("renders breadcrumbs, gallery, buy box, and accordions", () => {
    const html = renderHtml(detail);
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("/a.svg");
    expect(html).toContain("Zzprice");
    expect(html).toContain('aria-expanded="false"');
  });

  it("keeps the mobile/desktop column order in one markup source", () => {
    const html = renderHtml(detail);
    expect(html).toContain("order-2 md:order-1");
    expect(html).toContain("order-1 md:order-2");
  });

  it("omits the cross-sell rail unless heading and count are both present", () => {
    expect(renderHtml(detail)).not.toContain("Zzcross");

    const withRail = renderHtml(
      <ProductDetailTemplate
        breadcrumbs={{ trail: [] }}
        gallery={{ media: [] }}
        buyBox={{ title: "Zzp", priceLabel: "Zzprice", swatches: [], ctaSlot: null, trustBadges: [] }}
        accordions={{ sections: [] }}
        crossSellHeading="Zzcross"
        crossSellCount={1}
        crossSellCards={<ProductCard href="/zz1" name="Zzrelated" priceLabel="Zzp1" />}
      />,
    );
    expect(withRail).toContain("Zzcross");
    expect(withRail).toContain("Zzrelated");

    const zeroCount = renderHtml(
      <ProductDetailTemplate
        breadcrumbs={{ trail: [] }}
        gallery={{ media: [] }}
        buyBox={{ title: "Zzp", priceLabel: "Zzprice", swatches: [], ctaSlot: null, trustBadges: [] }}
        accordions={{ sections: [] }}
        crossSellHeading="Zzcross"
        crossSellCount={0}
        crossSellCards={<ProductCard href="/zz1" name="Zzrelated" priceLabel="Zzp1" />}
      />,
    );
    expect(zeroCount).not.toContain("Zzcross");
    expect(zeroCount).not.toContain("Zzrelated");
  });

  it("renders the CTA slot exactly as the route supplied it", () => {
    const html = renderHtml(
      <ProductDetailTemplate
        breadcrumbs={{ trail: [] }}
        gallery={{ media: [] }}
        buyBox={{
          title: "Zzp",
          priceLabel: "Zzprice",
          swatches: [],
          ctaSlot: <button type="submit">Zzpay</button>,
          trustBadges: [],
        }}
        accordions={{ sections: [] }}
      />,
    );
    expect(html).toContain('<button type="submit">Zzpay</button>');
  });

  it("renders no CTA chrome when the payment gate leaves the slot empty", () => {
    const html = renderHtml(
      <ProductDetailTemplate
        breadcrumbs={{ trail: [] }}
        gallery={{ media: [] }}
        buyBox={{ title: "Zzp", priceLabel: "Zzprice", swatches: [], ctaSlot: null, trustBadges: [] }}
        accordions={{ sections: [] }}
      />,
    );
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<form");
  });
});

describe("ContentPageTemplate — JSON-driven section stack", () => {
  const sections: ContentSection[] = [
    { kind: "editorialSplit", heading: "Zzed", body: "Zzedbody", mediaSide: "left" },
    { kind: "iconPillars", items: [{ title: "Zzpillar", body: "Zzpillarbody" }] },
    { kind: "stepCarousel", steps: [{ label: "Zzstep", body: "Zzstepbody" }] },
    { kind: "quoteBlock", quote: "Zzquote" },
    { kind: "fullBleedBanner", headline: "Zzbanner" },
  ];

  it("renders every section kind in author order", () => {
    const html = renderHtml(<ContentPageTemplate hero={{ title: "Zzhero" }} sections={sections} />);
    const order = ["Zzhero", "Zzed", "Zzpillar", "Zzstep", "Zzquote", "Zzbanner"].map((token) =>
      html.indexOf(token),
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("renders the hero alone when the page has no sections", () => {
    expect(visibleText(<ContentPageTemplate hero={{ title: "Zzhero" }} sections={[]} />)).toBe(
      "Zzhero",
    );
  });

  it("adds only the step-number labels that the carousel owns", () => {
    const node = (
      <ContentPageTemplate
        hero={{ title: "Zzhero" }}
        sections={[
          {
            kind: "stepCarousel",
            steps: [
              { label: "Zzone", body: "Zzbodyone" },
              { label: "Zztwo", body: "Zzbodytwo" },
            ],
          },
        ]}
      />
    );
    expect(visibleText(node)).toBe("Zzhero Step 1 Zzone Zzbodyone Step 2 Zztwo Zzbodytwo");
  });
});
