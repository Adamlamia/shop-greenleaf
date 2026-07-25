// CORE — do not edit in forks.
// Tests for the product-slug contract (M2 review round): the reserved "c"
// segment must be rejected structurally, not by seed-file convention.
import { describe, expect, it } from "vitest";

import { RESERVED_PRODUCT_SLUGS, productSlugSchema } from "../slugs";

describe("productSlugSchema — happy path", () => {
  it.each([["deep-cleaning"], ["sofa"], ["a1-b2-c3"], ["x"]])("accepts %j", (slug) => {
    expect(productSlugSchema.safeParse(slug).success).toBe(true);
  });
});

describe("productSlugSchema — reserved segments", () => {
  it('rejects "c" with an error naming the route-shadowing reason', () => {
    const result = productSlugSchema.safeParse("c");
    expect(result.success).toBe(false);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? "";
      expect(message).toContain('"c" is a reserved route segment');
      expect(message).toContain("unreachable");
    }
  });

  it("every reserved slug is rejected (list and schema stay in lockstep)", () => {
    for (const slug of RESERVED_PRODUCT_SLUGS) {
      expect(productSlugSchema.safeParse(slug).success).toBe(false);
    }
  });
});

describe("productSlugSchema — malformed slugs", () => {
  it.each([[""], ["Deep-Cleaning"], ["deep cleaning"], ["deep_cleaning"], ["-leading"], ["trailing-"], ["ünïcode"]])(
    "rejects %j as non-kebab",
    (slug) => {
      const result = productSlugSchema.safeParse(slug);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain("lowercase-kebab");
      }
    },
  );
});
