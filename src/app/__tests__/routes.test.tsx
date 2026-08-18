// CORE — do not edit in forks.
// M4-R4 — route-level smoke tests (requirement 5).
//
// Every page is an async server component, so the tests await the component
// function and render the returned element with react-dom/server. Catalog and
// content services are mocked at their module boundary (@/lib/catalog,
// @/lib/content) — never a real database, never fs.
//
// Two states are proven per catalog-backed route: a seeded-shape fixture, and
// the degraded path when the service throws CatalogUnavailableError. The
// degraded assertions check the template-owned state (the catalog-down notice
// inside real markup), not that the route threw.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  // Mirrors the sanitized signal from src/lib/catalog: the routes branch on
  // `instanceof`, so the mock must throw a real class, not a plain object.
  class CatalogUnavailableError extends Error {
    constructor() {
      super("Catalog data is temporarily unavailable.");
      this.name = "CatalogUnavailableError";
    }
  }
  return {
    CatalogUnavailableError,
    getCategories: vi.fn(),
    getFeaturedProducts: vi.fn(),
    getProducts: vi.fn(),
    getProductBySlug: vi.fn(),
    getProductSlugs: vi.fn(),
    getLandingContent: vi.fn(),
    getContentPage: vi.fn(),
    isPayNowAvailable: vi.fn(),
    notFound: vi.fn((): never => {
      throw new Error("NEXT_NOT_FOUND");
    }),
  };
});

vi.mock("@/lib/catalog", () => ({
  CatalogUnavailableError: mocks.CatalogUnavailableError,
  getCategories: mocks.getCategories,
  getFeaturedProducts: mocks.getFeaturedProducts,
  getProducts: mocks.getProducts,
  getProductBySlug: mocks.getProductBySlug,
  getProductSlugs: mocks.getProductSlugs,
}));

vi.mock("@/lib/content", () => ({
  getLandingContent: mocks.getLandingContent,
  getContentPage: mocks.getContentPage,
  contentImageUrl: (file: string) => `/api/content-images/${file}`,
}));

// Fixture identity: the catalog route label is a config decision, so the
// tests must not depend on the shipped fork's label or currency.
vi.mock("@/lib/config", () => ({
  storeConfig: {
    identity: { locale: "en-MY", currency: "MYR" },
    showcase: { catalogRouteLabel: "zzcatalog", featuredCount: 2 },
    features: { inquiryForm: true },
  },
}));

vi.mock("@/lib/payments", () => ({ isPayNowAvailable: mocks.isPayNowAvailable }));

// The server action pulls in the order flow (and Prisma) — stubbed so the
// detail route stays a pure render test.
vi.mock("../[catalog]/[slug]/actions", () => ({ createOrderAction: vi.fn() }));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/zzcatalog",
}));

import AboutPage from "../about/page";
import CategoryPage from "../[catalog]/c/[category]/page";
import CatalogPage from "../[catalog]/page";
import HomePage from "../page";
import ProductDetailPage from "../[catalog]/[slug]/page";

import { renderHtml, visibleText } from "../../components/__tests__/helpers";

const DEGRADED_COPY = "Catalog temporarily unavailable";

const landingFixture = {
  hero: { title: "Zzhero", subtitle: "Zzsub", ctaLabel: "Zzcta", image: "zzhero.svg" },
  sections: [{ heading: "Zzsection", body: "Zzsectionbody" }],
  valueProps: [{ title: "Zzvp", body: "Zzvpbody" }],
};

const cardFixture = {
  id: "zz1",
  name: "Zzproduct",
  slug: "zzproduct",
  priceMinor: 28000,
  showcaseOnly: false,
  images: ["zzcover.svg"],
  category: { name: "Zzcat", slug: "zzcat" },
};

const detailFixture = { ...cardFixture, description: "Zzdescription" };

const categoryFixture = { id: "zzc1", name: "Zzcat", slug: "zzcat" };

function card(index: number) {
  return { ...cardFixture, id: `zz${index}`, name: `Zzproduct${index}`, slug: `zzproduct-${index}` };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getLandingContent.mockResolvedValue(landingFixture);
  mocks.getContentPage.mockResolvedValue({ hero: { title: "Zzabout" }, sections: [] });
  mocks.getCategories.mockResolvedValue([categoryFixture]);
  mocks.getFeaturedProducts.mockResolvedValue([cardFixture]);
  mocks.getProducts.mockResolvedValue([cardFixture]);
  mocks.getProductBySlug.mockResolvedValue(detailFixture);
  mocks.isPayNowAvailable.mockReturnValue(false);
});

describe("/ — landing route", () => {
  it("renders the home template from validated content and seeded catalog data", async () => {
    const html = renderHtml(await HomePage());
    expect(html).toContain("Zzhero");
    expect(html).toContain("Zzvp");
    expect(html).toContain("Zzsection");
    expect(html).toContain("Zzproduct");
    expect(html).toContain('href="/zzcatalog/c/zzcat"');
    expect(html).not.toContain(DEGRADED_COPY);
  });

  it("asks for exactly the configured number of featured products", async () => {
    await HomePage();
    expect(mocks.getFeaturedProducts).toHaveBeenCalledWith(2);
  });

  it("renders the catalog-down notice instead of throwing when the catalog is unavailable", async () => {
    mocks.getFeaturedProducts.mockRejectedValue(new mocks.CatalogUnavailableError());
    const html = renderHtml(await HomePage());
    expect(html).toContain(DEGRADED_COPY);
    // Content-driven sections survive a database outage.
    expect(html).toContain("Zzhero");
    expect(html).toContain("Zzsection");
    expect(html).not.toContain("Zzproduct");
  });

  it("rethrows an unexpected catalog failure instead of degrading silently", async () => {
    mocks.getCategories.mockRejectedValue(new Error("zzunexpected"));
    await expect(HomePage()).rejects.toThrow("zzunexpected");
  });
});

describe("/[catalog] — listing route", () => {
  const request = (
    catalog = "zzcatalog",
    query: { sort?: string; page?: string } = {},
  ) => ({
    params: Promise.resolve({ catalog }),
    searchParams: Promise.resolve(query),
  });

  it("renders the listing template with the seeded products", async () => {
    const html = renderHtml(await CatalogPage(request()));
    expect(html).toContain("Zzcatalog"); // header title derived from the segment
    expect(html).toContain("Zzproduct");
    expect(html).toContain('id="plp-sort"');
    expect(html).toContain("1 item");
    expect(html).not.toContain(DEGRADED_COPY);
  });

  it("404s for a segment that is not the configured catalog label", async () => {
    await expect(CatalogPage(request("zzwrong"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("passes the narrowed sort through to the catalog service", async () => {
    await CatalogPage(request("zzcatalog", { sort: "price-asc" }));
    expect(mocks.getProducts).toHaveBeenCalledWith({ sort: "price-asc" });

    mocks.getProducts.mockClear();
    await CatalogPage(request("zzcatalog", { sort: "zzbogus" }));
    expect(mocks.getProducts).toHaveBeenCalledWith({ sort: "newest" });
  });

  it("paginates a large result set to one page of cards", async () => {
    mocks.getProducts.mockResolvedValue(Array.from({ length: 30 }, (_, index) => card(index)));
    const html = renderHtml(await CatalogPage(request("zzcatalog", { page: "2" })));
    expect(html).toContain("30 items");
    expect(html).toContain('aria-label="Pagination"');
    // Page 2 of 30 items at 24 per page holds the tail only.
    expect(html).toContain("Zzproduct29");
    expect(html).not.toContain("Zzproduct0<");
    expect(html).toContain('aria-current="page"');
  });

  it("renders the empty-state band for a healthy but empty catalog", async () => {
    mocks.getProducts.mockResolvedValue([]);
    const html = renderHtml(await CatalogPage(request()));
    expect(html).toContain("Nothing here yet");
    expect(html).not.toContain(DEGRADED_COPY);
  });

  it("renders the degraded listing when the catalog service throws", async () => {
    mocks.getProducts.mockRejectedValue(new mocks.CatalogUnavailableError());
    const node = await CatalogPage(request());
    expect(visibleText(node)).toContain(DEGRADED_COPY);
    expect(renderHtml(node)).toContain("Zzcatalog"); // heading still present
    expect(mocks.notFound).not.toHaveBeenCalled();
  });
});

describe("/[catalog]/c/[category] — category route", () => {
  const request = (
    category = "zzcat",
    catalog = "zzcatalog",
    query: { sort?: string; page?: string } = {},
  ) => ({
    params: Promise.resolve({ catalog, category }),
    searchParams: Promise.resolve(query),
  });

  it("renders the listing filtered to the requested category", async () => {
    const html = renderHtml(await CategoryPage(request()));
    expect(mocks.getProducts).toHaveBeenCalledWith({ categorySlug: "zzcat", sort: "newest" });
    expect(html).toContain("Zzcat"); // header uses the category name, not the segment
    expect(html).toContain("Zzproduct");
  });

  it("404s for a category slug the catalog does not know", async () => {
    await expect(CategoryPage(request("zzmissing"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("404s for a wrong catalog segment before touching the catalog service", async () => {
    await expect(CategoryPage(request("zzcat", "zzwrong"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.getProducts).not.toHaveBeenCalled();
  });

  it("falls back to the catalog label in the degraded state (category name unknown)", async () => {
    mocks.getProducts.mockRejectedValue(new mocks.CatalogUnavailableError());
    const node = await CategoryPage(request());
    expect(visibleText(node)).toBe(`Zzcatalog ${DEGRADED_COPY} Please check back shortly.`);
  });
});

describe("/[catalog]/[slug] — product detail route", () => {
  const request = (slug = "zzproduct", catalog = "zzcatalog") => ({
    params: Promise.resolve({ catalog, slug }),
  });

  it("renders the detail template for a published product", async () => {
    mocks.getProducts.mockResolvedValue([cardFixture, card(9)]);
    const html = renderHtml(await ProductDetailPage(request()));
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain("Zzproduct");
    expect(html).toContain("/api/content-images/zzcover.svg");
    expect(html).toContain("Details");
    expect(html).toContain("Zzdescription");
    // Cross-sell rail excludes the product being viewed.
    expect(html).toContain("More in Zzcat");
    expect(html).toContain("Zzproduct9");
  });

  it("404s for an unknown slug", async () => {
    mocks.getProductBySlug.mockResolvedValue(null);
    await expect(ProductDetailPage(request("zzmissing"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders only the catalog-down notice when the catalog is unavailable", async () => {
    mocks.getProductBySlug.mockRejectedValue(new mocks.CatalogUnavailableError());
    const node = await ProductDetailPage(request());
    expect(visibleText(node)).toBe(`${DEGRADED_COPY} Please check back shortly.`);
  });

  it("keeps the page alive when only the cross-sell query fails", async () => {
    mocks.getProducts.mockRejectedValue(new mocks.CatalogUnavailableError());
    const html = renderHtml(await ProductDetailPage(request()));
    expect(html).toContain("Zzdescription");
    expect(html).not.toContain(DEGRADED_COPY);
    expect(html).not.toContain("More in Zzcat");
  });

  it("mounts the payment CTA only when the payment gate opens", async () => {
    expect(renderHtml(await ProductDetailPage(request()))).not.toContain("Pay Now");

    mocks.isPayNowAvailable.mockReturnValue(true);
    const html = renderHtml(await ProductDetailPage(request()));
    expect(html).toContain("Pay Now");
    expect(html).toContain('name="email"');
  });
});

describe("/about — content page route", () => {
  it("renders the hero and every authored section kind in order", async () => {
    mocks.getContentPage.mockResolvedValue({
      hero: { title: "Zzabout", subtitle: "Zzaboutsub" },
      sections: [
        { kind: "editorialSplit", heading: "Zzed", body: "Zzedbody" },
        { kind: "iconPillars", items: [{ title: "Zzpillar", body: "Zzpillarbody" }] },
        { kind: "stepCarousel", steps: [{ label: "Zzstep", body: "Zzstepbody" }] },
        { kind: "quoteBlock", quote: "Zzquote" },
        { kind: "fullBleedBanner", headline: "Zzbanner" },
      ],
    });
    const html = renderHtml(await AboutPage());
    const order = ["Zzabout", "Zzed", "Zzpillar", "Zzstep", "Zzquote", "Zzbanner"].map((token) =>
      html.indexOf(token),
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("reads the content file the route names", async () => {
    await AboutPage();
    expect(mocks.getContentPage).toHaveBeenCalledWith("about.json");
  });

  it("renders the hero alone when the fork authored no sections", async () => {
    expect(visibleText(await AboutPage())).toBe("Zzabout");
  });

  it("fails loudly when the content file is missing or invalid", async () => {
    // Deliberate asymmetry with the catalog routes: content is a build-time
    // authoring contract, so a broken file must not degrade quietly.
    mocks.getContentPage.mockRejectedValue(new Error("zzinvalid content"));
    await expect(AboutPage()).rejects.toThrow("zzinvalid content");
  });
});
