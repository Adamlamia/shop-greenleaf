// CORE — do not edit in forks.
// Unit tests for the store.config.ts Zod contract (M2 test round).
// Each namespace sub-schema is tested independently (mirrors the schema's
// composability design), plus the composed schema's no-silent-defaults
// guarantee: nothing is ever auto-filled behind a fork's back.
import { describe, expect, it } from "vitest";

import {
  featuresSchema,
  identitySchema,
  paymentSchema,
  showcaseSchema,
  storeConfigSchema,
  supportSchema,
  themeSchema,
} from "../schema";

/* Valid fixture — mirrors the sample shop shape; contains no secrets. */
const validConfig = {
  identity: {
    name: "Test Shop",
    description: "A test shop.",
    locale: "en-MY",
    currency: "MYR",
  },
  theme: {
    primary: "#7c3aed",
    primaryForeground: "#ffffff",
    radius: "0.5rem",
    font: "Inter",
    spacing: "1.5rem",
  },
  payment: { provider: "billplz" as const },
  support: { chatdaddy: { enabled: false } },
  // Lockstep with the chain-#7 payNow promotion (report #6 §5a): the fixture
  // carries the now-required flag; false = the pre-M3 no-payment-UI posture.
  features: { cart: false, reviews: false, wishlist: false, inquiryForm: true, payNow: false },
  showcase: {
    catalogRouteLabel: "services",
    featuredCount: 3,
    landingContentFile: "landing.json",
  },
};

describe("identitySchema", () => {
  it("accepts a valid identity", () => {
    expect(identitySchema.safeParse(validConfig.identity).success).toBe(true);
  });

  it.each(["RINGGIT", "my", ""])('rejects non-ISO currency "%s"', (currency) => {
    const result = identitySchema.safeParse({ ...validConfig.identity, currency });
    expect(result.success).toBe(false);
  });

  it("names identity.currency in the ISO error message", () => {
    const result = identitySchema.safeParse({ ...validConfig.identity, currency: "RINGGIT" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("identity.currency");
      expect(result.error.issues[0]?.message).toContain("3-letter ISO");
    }
  });

  it("rejects an empty name", () => {
    expect(identitySchema.safeParse({ ...validConfig.identity, name: "" }).success).toBe(false);
  });
});

describe("themeSchema", () => {
  it("accepts a valid theme", () => {
    expect(themeSchema.safeParse(validConfig.theme).success).toBe(true);
  });

  it("accepts 3-digit hex shorthand", () => {
    expect(themeSchema.safeParse({ ...validConfig.theme, primary: "#fff" }).success).toBe(true);
  });

  it.each(["7c3aed", "#7c3ae", "rgb(1,2,3)", "purple", ""])(
    'rejects non-hex primary "%s"',
    (primary) => {
      expect(themeSchema.safeParse({ ...validConfig.theme, primary }).success).toBe(false);
    },
  );

  it("requires the M2 contrast token (primaryForeground)", () => {
    const { primaryForeground: _omitted, ...rest } = validConfig.theme;
    expect(themeSchema.safeParse(rest).success).toBe(false);
  });

  it("requires the M2 spacing token", () => {
    const { spacing: _omitted, ...rest } = validConfig.theme;
    expect(themeSchema.safeParse(rest).success).toBe(false);
  });
});

describe("themeSchema — backward compatibility with optional tokens", () => {
  const minimalTheme = {
    primary: "#7c3aed",
    primaryForeground: "#ffffff",
    radius: "0.5rem",
    font: "Inter",
    spacing: "1.5rem",
  };

  it("config with ONLY the original 5 fields still validates", () => {
    const result = themeSchema.safeParse(minimalTheme);
    expect(result.success).toBe(true);
  });

  it("config with some optional fields present validates", () => {
    const partialOptional = {
      ...minimalTheme,
      secondary: "#3B82F6",
      accent: "#EA580C",
    };
    const result = themeSchema.safeParse(partialOptional);
    expect(result.success).toBe(true);
  });

  it("config with all fields present validates", () => {
    const allFields = {
      ...minimalTheme,
      secondary: "#3B82F6",
      accent: "#EA580C",
      background: "#EFF6FF",
      foreground: "#1E3A8A",
      muted: "#E9EEF6",
      border: "#BFDBFE",
      destructive: "#DC2626",
      ring: "#1E40AF",
    };
    const result = themeSchema.safeParse(allFields);
    expect(result.success).toBe(true);
  });

  it("missing required field 'primary' fails with readable error", () => {
    const { primary: _omitted, ...rest } = minimalTheme;
    const result = themeSchema.safeParse(rest);
    expect(result.success).toBe(false);
    if (!result.success) {
      // Zod reports missing required fields
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("missing required field 'primaryForeground' fails with readable error", () => {
    const { primaryForeground: _omitted, ...rest } = minimalTheme;
    const result = themeSchema.safeParse(rest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("missing required field 'radius' fails with readable error", () => {
    const { radius: _omitted, ...rest } = minimalTheme;
    const result = themeSchema.safeParse(rest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("missing required field 'font' fails with readable error", () => {
    const { font: _omitted, ...rest } = minimalTheme;
    const result = themeSchema.safeParse(rest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("missing required field 'spacing' fails with readable error", () => {
    const { spacing: _omitted, ...rest } = minimalTheme;
    const result = themeSchema.safeParse(rest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("invalid hex in optional field fails validation", () => {
    const invalid = { ...minimalTheme, secondary: "not-a-color" };
    const result = themeSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes("secondary"))).toBe(true);
    }
  });
});

describe("paymentSchema (discriminated union)", () => {
  it("accepts each known provider", () => {
    expect(paymentSchema.safeParse({ provider: "billplz" }).success).toBe(true);
    expect(paymentSchema.safeParse({ provider: "hitpay" }).success).toBe(true);
  });

  it("rejects an unknown provider with a discriminator error on 'provider'", () => {
    const result = paymentSchema.safeParse({ provider: "stripe" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.code).toBe("invalid_union_discriminator");
      expect(result.error.issues[0]?.path).toEqual(["provider"]);
    }
  });

  it("rejects a missing provider (no default branch is ever chosen)", () => {
    const result = paymentSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["provider"]);
    }
  });

  // Provider-specific required fields land in M3 (adapter finalization);
  // today's provider fields are optional stubs, so the closest guard is
  // wrong-typed provider fields being rejected rather than coerced.
  it("rejects wrong-typed provider-specific fields", () => {
    expect(paymentSchema.safeParse({ provider: "billplz", collectionId: 42 }).success).toBe(false);
    expect(
      paymentSchema.safeParse({ provider: "hitpay", paymentMethods: "fpx" }).success,
    ).toBe(false);
  });
});

describe("supportSchema / featuresSchema", () => {
  it("accepts valid support and features blocks", () => {
    expect(supportSchema.safeParse(validConfig.support).success).toBe(true);
    expect(featuresSchema.safeParse(validConfig.features).success).toBe(true);
  });

  it("rejects a missing chatdaddy.enabled flag (no implicit off)", () => {
    expect(supportSchema.safeParse({ chatdaddy: {} }).success).toBe(false);
  });

  it("rejects truthy non-boolean feature flags (no coercion)", () => {
    expect(
      featuresSchema.safeParse({ ...validConfig.features, cart: "yes" }).success,
    ).toBe(false);
  });

  // Chain #7 lockstep (report #6 §5a): payNow is required — a fork must
  // decide, explicitly, whether payment UI may render; absence is an error.
  it("rejects a features block missing payNow (no implicit off)", () => {
    const { payNow: _payNow, ...withoutPayNow } = validConfig.features;
    expect(featuresSchema.safeParse(withoutPayNow).success).toBe(false);
  });
});

describe("showcaseSchema", () => {
  it("accepts a valid showcase block", () => {
    expect(showcaseSchema.safeParse(validConfig.showcase).success).toBe(true);
  });

  it.each(["our products", "products/list", "Products", ""])(
    'rejects non-slug catalogRouteLabel "%s"',
    (catalogRouteLabel) => {
      expect(
        showcaseSchema.safeParse({ ...validConfig.showcase, catalogRouteLabel }).success,
      ).toBe(false);
    },
  );

  it.each(["products", "services", "menu-items"])(
    'accepts slug catalogRouteLabel "%s"',
    (catalogRouteLabel) => {
      expect(
        showcaseSchema.safeParse({ ...validConfig.showcase, catalogRouteLabel }).success,
      ).toBe(true);
    },
  );

  it.each([
    [0, false],
    [1, true],
    [12, true],
    [13, false],
  ])("featuredCount boundary: %i → valid=%s", (featuredCount, valid) => {
    expect(
      showcaseSchema.safeParse({ ...validConfig.showcase, featuredCount }).success,
    ).toBe(valid);
  });

  it("rejects a fractional featuredCount", () => {
    expect(
      showcaseSchema.safeParse({ ...validConfig.showcase, featuredCount: 2.5 }).success,
    ).toBe(false);
  });
});

describe("storeConfigSchema — no silent defaults", () => {
  it("parse of {} fails: every namespace is required, nothing auto-fills", () => {
    const result = storeConfigSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      const missing = result.error.issues.map((issue) => issue.path[0]);
      for (const namespace of ["identity", "theme", "payment", "support", "features", "showcase"]) {
        expect(missing).toContain(namespace);
      }
    }
  });

  it("each sub-schema independently rejects {}", () => {
    for (const schema of [identitySchema, themeSchema, supportSchema, featuresSchema, showcaseSchema]) {
      expect(schema.safeParse({}).success).toBe(false);
    }
  });

  it("a valid config round-trips unchanged (no injected values)", () => {
    const parsed = storeConfigSchema.parse(validConfig);
    expect(parsed).toEqual(validConfig);
  });
});
