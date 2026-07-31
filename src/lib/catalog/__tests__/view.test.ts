// CORE — do not edit in forks.
// M4-R4 — catalog → template view-model mapping (src/lib/catalog/view.ts).
//
// R3 shipped this mapper with no unit coverage: the routes were the only
// caller and the degraded build was the only evidence. These tests pin the
// searchParams contract (sort narrowing, page clamping, href shape) and the
// card mapping (price formatting, missing-image fallback).
//
// storeConfig is mocked so the route label and the currency/locale used by
// displayPrice are fixtures, not the shipped fork's identity — the mapper
// reads config at call time by design. Price assertions stay structural
// (symbol + digit shape) for the same ICU-portability reason as
// src/lib/__tests__/format.test.ts.
import { describe, expect, it, vi } from "vitest";

const mockConfig = vi.hoisted(() => ({
  identity: { locale: "en-MY", currency: "MYR" },
  showcase: { catalogRouteLabel: "zzcatalog" },
}));

vi.mock("@/lib/config", () => ({ storeConfig: mockConfig }));

import type { ProductCardData } from "@/lib/catalog";
import {
  CATALOG_SORT_OPTIONS,
  catalogPageHref,
  parseCatalogSort,
  parsePageParam,
  PLP_PAGE_SIZE,
  toProductCardProps,
} from "@/lib/catalog/view";

function product(overrides: Partial<ProductCardData> = {}): ProductCardData {
  return {
    id: "zzid",
    name: "Zzproduct",
    slug: "zzproduct",
    priceMinor: 28000,
    showcaseOnly: false,
    images: [],
    category: null,
    ...overrides,
  };
}

describe("catalog sort options — searchParams contract", () => {
  it("exposes the four documented sort values in toolbar order", () => {
    expect(CATALOG_SORT_OPTIONS.map((option) => option.value)).toEqual([
      "newest",
      "name",
      "price-asc",
      "price-desc",
    ]);
  });

  it("gives every option a non-empty label for the select control", () => {
    for (const option of CATALOG_SORT_OPTIONS) {
      expect(option.label.length).toBeGreaterThan(0);
    }
  });

  it("keeps the page size within the query ceiling (200 rows → ≤ 9 pages)", () => {
    expect(PLP_PAGE_SIZE).toBe(24);
    expect(Math.ceil(200 / PLP_PAGE_SIZE)).toBeLessThanOrEqual(9);
  });
});

describe("parseCatalogSort", () => {
  it.each(CATALOG_SORT_OPTIONS.map((option) => option.value))("accepts %s verbatim", (value) => {
    expect(parseCatalogSort(value)).toBe(value);
  });

  it.each([
    ["undefined", undefined],
    ["empty string", ""],
    ["unknown key", "zzbogus"],
    ["wrong case", "Newest"],
    ["prisma-ish injection", "price-asc; drop table"],
  ])("falls back to newest for %s", (_label, value) => {
    expect(parseCatalogSort(value as string | undefined)).toBe("newest");
  });
});

describe("parsePageParam — clamping", () => {
  it.each([
    ["absent", undefined, 5, 1],
    ["page 1", "1", 5, 1],
    ["mid range", "3", 5, 3],
    ["last page", "5", 5, 5],
    ["above range", "99", 5, 5],
    ["zero", "0", 5, 1],
    ["negative", "-4", 5, 1],
    ["non-numeric", "zz", 5, 1],
    // M4-R5 defect (e) fix: trailing junk no longer parses leniently — the
    // whole value must be digits, consistent with the strict sort param.
    ["trailing junk", "2zz", 5, 1],
    ["decimal", "1.5", 5, 1],
    ["empty catalog (pageCount 0)", "3", 0, 1],
  ])("%s → %s of %s pages yields %s", (_label, value, pageCount, expected) => {
    expect(parsePageParam(value as string | undefined, pageCount as number)).toBe(expected);
  });
});

describe("catalogPageHref — canonical URLs", () => {
  it("drops both params for the default sort on page 1", () => {
    expect(catalogPageHref("/zzcatalog", "newest", 1)).toBe("/zzcatalog");
  });

  it("emits sort alone when only the sort is non-default", () => {
    expect(catalogPageHref("/zzcatalog", "price-asc", 1)).toBe("/zzcatalog?sort=price-asc");
  });

  it("emits page alone when only the page is non-default", () => {
    expect(catalogPageHref("/zzcatalog", "newest", 3)).toBe("/zzcatalog?page=3");
  });

  it("emits both, sort first, when both are non-default", () => {
    expect(catalogPageHref("/zzcatalog", "price-desc", 2)).toBe(
      "/zzcatalog?sort=price-desc&page=2",
    );
  });

  it("preserves a nested category base path unchanged", () => {
    expect(catalogPageHref("/zzcatalog/c/zzcat", "name", 4)).toBe(
      "/zzcatalog/c/zzcat?sort=name&page=4",
    );
  });
});

describe("toProductCardProps — card mapping", () => {
  it("builds the href from the configured catalog route label and the slug", () => {
    expect(toProductCardProps(product({ slug: "zzslug" })).href).toBe("/zzcatalog/zzslug");
  });

  it("formats the price through the configured currency", () => {
    const priceLabel = toProductCardProps(product({ priceMinor: 28000 })).priceLabel;
    expect(priceLabel).toContain("RM");
    expect(priceLabel).toMatch(/280[.,]00/);
  });

  it('maps showcase-only items to "Price on request" instead of an amount', () => {
    expect(toProductCardProps(product({ priceMinor: 28000, showcaseOnly: true })).priceLabel).toBe(
      "Price on request",
    );
  });

  it("uses the first image as the cover and serves it via the sanitized route", () => {
    const props = toProductCardProps(product({ images: ["cover.svg", "second.svg"] }));
    expect(props.image).toEqual({ src: "/api/content-images/cover.svg", alt: "Zzproduct" });
  });

  it("omits the image entirely when the product has none", () => {
    // ProductCard owns the placeholder — the mapper must not invent a src.
    expect(toProductCardProps(product({ images: [] })).image).toBeUndefined();
  });

  it("passes the category name through and tolerates an uncategorized product", () => {
    expect(
      toProductCardProps(product({ category: { name: "Zzcat", slug: "zzcat" } })).categoryLabel,
    ).toBe("Zzcat");
    expect(toProductCardProps(product({ category: null })).categoryLabel).toBeUndefined();
  });

  it("copies the product name verbatim (no title-casing or truncation)", () => {
    const name = "zz PRODUCT — with punctuation & a very long tail of characters";
    expect(toProductCardProps(product({ name })).name).toBe(name);
  });

  it("reuses the product name as the image alt text", () => {
    const props = toProductCardProps(product({ name: "Zzalt", images: ["a.svg"] }));
    expect(props.image?.alt).toBe("Zzalt");
  });
});
