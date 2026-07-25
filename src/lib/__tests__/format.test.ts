// CORE — do not edit in forks.
// Unit tests for locale/currency price formatting (M2 test round).
//
// The real storeConfig is swapped for a mutable mock so currency/locale can
// vary per test — formatPrice reads identity at call time by design.
// Assertions are structural (symbol presence, digit shapes) rather than
// byte-exact: ICU output differs across environments in whitespace (NBSP)
// and symbol placement, and pinning bytes would make the suite flaky.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockIdentity = vi.hoisted(() => ({
  name: "Test Shop",
  description: "A test shop.",
  locale: "en-MY",
  currency: "MYR",
}));

vi.mock("@/lib/config", () => ({ storeConfig: { identity: mockIdentity } }));

import { displayPrice, formatPrice } from "@/lib/format";

beforeEach(() => {
  mockIdentity.locale = "en-MY";
  mockIdentity.currency = "MYR";
});

describe("formatPrice — 2-decimal currency (MYR)", () => {
  it("formats minor units with the currency symbol and two decimals", () => {
    const out = formatPrice(28000);
    expect(out).toContain("RM");
    expect(out).toMatch(/280[.,]00/); // 28000 sen → 280.00, ÷100 applied
  });

  it("formats zero as a valid two-decimal amount", () => {
    expect(formatPrice(0)).toMatch(/0[.,]00/);
  });

  it("keeps sub-unit precision (1 sen)", () => {
    expect(formatPrice(1)).toMatch(/0[.,]01/);
  });
});

describe("formatPrice — 0-decimal currency (JPY)", () => {
  beforeEach(() => {
    mockIdentity.locale = "ja-JP";
    mockIdentity.currency = "JPY";
  });

  it("passes minor units through without dividing by 100", () => {
    const out = formatPrice(500);
    expect(out).toMatch(/500/); // 500 minor JPY is ¥500, not ¥5.00
    expect(out).not.toMatch(/\d[.,]\d/); // no fraction digits at all
  });
});

describe("formatPrice — locale sensitivity", () => {
  it("uses the configured locale's number shape (de-DE: decimal comma)", () => {
    mockIdentity.locale = "de-DE";
    mockIdentity.currency = "EUR";
    const out = formatPrice(123456);
    expect(out).toContain("€");
    expect(out).toMatch(/234,56/); // 1.234,56 — comma is the decimal separator
  });
});

describe("displayPrice — request-quote branch", () => {
  it("returns the formatted price for regular items", () => {
    expect(displayPrice({ priceMinor: 28000, showcaseOnly: false })).toBe(formatPrice(28000));
  });

  it('returns "Price on request" for showcase-only items, ignoring the amount', () => {
    expect(displayPrice({ priceMinor: 0, showcaseOnly: true })).toBe("Price on request");
    expect(displayPrice({ priceMinor: 99999, showcaseOnly: true })).toBe("Price on request");
  });
});
