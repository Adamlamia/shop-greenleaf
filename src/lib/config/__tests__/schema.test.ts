// CORE — do not edit in forks.
// Unit tests for the store.config.ts Zod contract (M2 test round).
// Each namespace sub-schema is tested independently (mirrors the schema's
// composability design), plus the composed schema's no-silent-defaults
// guarantee: nothing is ever auto-filled behind a fork's back.
import { describe, expect, it } from "vitest";

import {
  analyticsSchema,
  featuresSchema,
  identitySchema,
  paymentSchema,
  showcaseSchema,
  storeConfigSchema,
  storeConfigWithTemplateSchema,
  supportSchema,
  templateConfigSchema,
  templateFooterSchema,
  templateHeaderSchema,
  templateLinkSchema,
  themeSchema,
} from "../schema";

// The real, shipped customization surface — imported raw (unvalidated) so
// the folded M4 schema is proven against what a fork actually authors,
// not against a hand-copied fixture that could drift from it.
import rawStoreConfig from "../../../../store.config";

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
    // analytics has a default — the parsed output includes it even when the
    // fixture omits it. Compare without that key to prove no other injection.
    const { analytics: _defaulted, ...parsedRest } = parsed;
    expect(parsedRest).toEqual(validConfig);
    expect(_defaulted).toBeDefined();
    expect(_defaulted.provider).toBeNull();
  });
});

/* ==================================================================== */
/* M4-R4 test round — the folded `template` namespace                    */
/*                                                                      */
/* The white-label promise is that every template slot is optional: a    */
/* fork deletes a block and the UI section collapses. That promise is    */
/* only real if (a) the shipped config validates as authored, (b) an     */
/* omitted slot resolves to an empty collection rather than undefined    */
/* (components index into these arrays), and (c) a malformed slot fails  */
/* loudly at build time with a message naming the offending field.       */
/* ==================================================================== */

describe("storeConfigWithTemplateSchema — the shipped store.config.ts", () => {
  it("accepts the shipped store.config.ts unchanged", () => {
    const result = storeConfigWithTemplateSchema.safeParse(rawStoreConfig);
    // Surface the real issues if this ever breaks — a bare `false` here is
    // the least useful failure message possible.
    expect(result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)).toEqual([]);
  });

  it("leaves the core namespaces byte-identical (template folding injects nothing)", () => {
    const parsed = storeConfigWithTemplateSchema.parse(rawStoreConfig);
    expect(parsed.identity).toEqual(rawStoreConfig.identity);
    expect(parsed.theme).toEqual(rawStoreConfig.theme);
    expect(parsed.payment).toEqual(rawStoreConfig.payment);
    expect(parsed.features).toEqual(rawStoreConfig.features);
    expect(parsed.showcase).toEqual(rawStoreConfig.showcase);
  });

  it("resolves the shipped template slots as authored", () => {
    const parsed = storeConfigWithTemplateSchema.parse(rawStoreConfig);
    expect(parsed.template.header.utilityLinks).toEqual(rawStoreConfig.template?.header?.utilityLinks);
    expect(parsed.template.footer.groups).toEqual(rawStoreConfig.template?.footer?.groups);
    expect(parsed.template.footer.social).toEqual(rawStoreConfig.template?.footer?.social);
    expect(parsed.template.footer.legalLinks).toEqual(rawStoreConfig.template?.footer?.legalLinks);
  });
});

describe("templateConfigSchema — every omitted slot defaults to an empty list", () => {
  it("a config with no `template` key at all resolves to fully-populated empty slots", () => {
    const parsed = storeConfigWithTemplateSchema.parse(validConfig);
    expect(parsed.template).toEqual({
      header: { utilityLinks: [] },
      footer: { groups: [], social: [], legalLinks: [] },
    });
  });

  it("`template: {}` resolves the same way as an absent template", () => {
    expect(templateConfigSchema.parse({})).toEqual({
      header: { utilityLinks: [] },
      footer: { groups: [], social: [], legalLinks: [] },
    });
  });

  it.each([
    ["header.utilityLinks", () => templateHeaderSchema.parse({}).utilityLinks],
    ["footer.groups", () => templateFooterSchema.parse({}).groups],
    ["footer.social", () => templateFooterSchema.parse({}).social],
    ["footer.legalLinks", () => templateFooterSchema.parse({}).legalLinks],
  ])("%s defaults to [] (never undefined)", (_slot, read) => {
    const value = read();
    expect(Array.isArray(value)).toBe(true);
    expect(value).toEqual([]);
  });

  it("a footer group without a links array defaults its links to []", () => {
    const parsed = templateFooterSchema.parse({ groups: [{ title: "Company" }] });
    expect(parsed.groups[0]?.links).toEqual([]);
  });

  it("the optional header slots stay undefined rather than being invented", () => {
    const parsed = templateHeaderSchema.parse({});
    expect(parsed.announcement).toBeUndefined();
    expect(parsed.logo).toBeUndefined();
  });

  it("the optional footer legal-bar slots stay undefined", () => {
    const parsed = templateFooterSchema.parse({});
    expect(parsed.phone).toBeUndefined();
    expect(parsed.legalText).toBeUndefined();
  });
});

describe("template slots — malformed slots fail loudly with a readable message", () => {
  /** Collects "path: message" strings so assertions read like build output. */
  function issuesOf(result: { success: boolean; error?: { issues: { path: (string | number)[]; message: string }[] } }) {
    return (result.error?.issues ?? []).map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  }

  // Zod 3 semantics discovered by M4-R4 (report §5) and fixed in M4-R5
  // (defect (c)): `z.string().min(1, "…")` alone only emits the authored
  // message for a present-but-empty string — an ABSENT key short-circuited
  // to the generic "Required". The schema now pairs every authored message
  // with `required_error`, so missing and empty keys report the same
  // readable, path-naming line.
  it("a utility link missing href is rejected with the authored message and array index", () => {
    const result = templateHeaderSchema.safeParse({
      utilityLinks: [{ label: "About us", href: "/about" }, { label: "No target" }],
    });
    expect(result.success).toBe(false);
    expect(issuesOf(result)).toEqual(['utilityLinks.1.href: "href" is required on template links']);
  });

  it("a present-but-empty href emits the authored template-link message", () => {
    const result = templateHeaderSchema.safeParse({ utilityLinks: [{ label: "x", href: "" }] });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain('"href" is required on template links');
  });

  it("a utility link missing label is rejected too (both halves of a link are required)", () => {
    const result = templateHeaderSchema.safeParse({ utilityLinks: [{ href: "/about" }] });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain("utilityLinks.0.label");
  });

  it("a footer group missing its heading is rejected, naming the field", () => {
    // The schema calls the group heading `title` — asserted against the
    // actual field name, not the prose label.
    const result = templateFooterSchema.safeParse({ groups: [{ links: [] }] });
    expect(result.success).toBe(false);
    expect(issuesOf(result)).toEqual(['groups.0.title: "template.footer.groups[].title" is required']);
  });

  it("an empty-string footer group heading is rejected with the authored message", () => {
    const result = templateFooterSchema.safeParse({ groups: [{ title: "", links: [] }] });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain('"template.footer.groups[].title" is required');
  });

  it("a social entry missing network or href is rejected with its path", () => {
    const missingNetwork = templateFooterSchema.safeParse({ social: [{ href: "https://example.com" }] });
    expect(missingNetwork.success).toBe(false);
    expect(issuesOf(missingNetwork).join("\n")).toContain("social.0.network");

    const missingHref = templateFooterSchema.safeParse({ social: [{ network: "Facebook" }] });
    expect(missingHref.success).toBe(false);
    expect(issuesOf(missingHref).join("\n")).toContain("social.0.href");
  });

  it("an announcement with an empty message is rejected, naming the config path", () => {
    const result = templateHeaderSchema.safeParse({ announcement: { message: "" } });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain(
      '"template.header.announcement.message" is required',
    );
  });

  it("a logo without alt text is rejected (a11y is a schema-level contract)", () => {
    const result = templateHeaderSchema.safeParse({ logo: { src: "/logo.svg" } });
    expect(result.success).toBe(false);
    expect(issuesOf(result)).toEqual(['logo.alt: "template.header.logo.alt" is required']);
  });

  it("an empty logo alt emits the authored message (empty alt is not valid a11y)", () => {
    const result = templateHeaderSchema.safeParse({ logo: { src: "/logo.svg", alt: "" } });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain('"template.header.logo.alt" is required');
  });

  it("a non-positive logo dimension is rejected", () => {
    const result = templateHeaderSchema.safeParse({
      logo: { src: "/logo.svg", alt: "Shop", width: 0, height: 40 },
    });
    expect(result.success).toBe(false);
  });

  it("a whole invalid template namespace surfaces through the composed schema", () => {
    const result = storeConfigWithTemplateSchema.safeParse({
      ...validConfig,
      template: { footer: { groups: [{ links: [] }] } },
    });
    expect(result.success).toBe(false);
    expect(issuesOf(result).join("\n")).toContain("template.footer.groups.0.title");
  });
});

describe("supportSchema — chatdaddy soft-gates when enabled without widgetId (M4 Integrations)", () => {
  it("enabled:true with no widgetId is silently valid — the widget skips rendering on its own", () => {
    // Soft-gate (M4 Integrations): the component returns null when !widgetId,
    // so the schema no longer rejects this combination.
    const result = supportSchema.safeParse({ chatdaddy: { enabled: true } });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.chatdaddy.widgetId).toBeUndefined();
  });

  it("an empty-string widgetId with enabled:true is accepted (soft-gate)", () => {
    // Empty string is falsy — the component still skips rendering.
    expect(supportSchema.safeParse({ chatdaddy: { enabled: true, widgetId: "" } }).success).toBe(
      true,
    );
  });

  it("enabled:true WITH a widgetId is valid — the activated posture", () => {
    const result = supportSchema.safeParse({ chatdaddy: { enabled: true, widgetId: "zzid" } });
    expect(result.success).toBe(true);
  });

  it("enabled:false needs no widgetId — the shipped default posture", () => {
    const result = supportSchema.safeParse({ chatdaddy: { enabled: false } });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.chatdaddy.widgetId).toBeUndefined();
  });

  it("the shipped config parses (flipped to enabled:false by the M4-R5 fix)", () => {
    const parsed = storeConfigWithTemplateSchema.parse(rawStoreConfig);
    expect(parsed.support.chatdaddy.enabled).toBe(false);
    expect(parsed.support.chatdaddy.widgetId).toBeUndefined();
  });

  it("`enabled` itself is required — no silent opt-in or opt-out", () => {
    expect(supportSchema.safeParse({ chatdaddy: {} }).success).toBe(false);
  });

  it("a non-boolean enabled flag is rejected", () => {
    expect(supportSchema.safeParse({ chatdaddy: { enabled: "yes" } }).success).toBe(false);
  });
});

describe("analyticsSchema — config-gated tracking (M4 Integrations)", () => {
  it("defaults to provider:null when omitted", () => {
    const result = analyticsSchema.parse({});
    expect(result.provider).toBeNull();
  });

  it("accepts provider:null explicitly", () => {
    const result = analyticsSchema.safeParse({ provider: null });
    expect(result.success).toBe(true);
  });

  it("accepts ga4 with a trackingId", () => {
    const result = analyticsSchema.safeParse({ provider: "ga4", trackingId: "G-ABC123" });
    expect(result.success).toBe(true);
  });

  it("rejects ga4 without a trackingId", () => {
    const result = analyticsSchema.safeParse({ provider: "ga4" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["trackingId"]);
      expect(result.error.issues[0]?.message).toContain("analytics.trackingId");
    }
  });

  it("rejects an unknown provider", () => {
    expect(analyticsSchema.safeParse({ provider: "segment" }).success).toBe(false);
  });

  it("the shipped config resolves analytics.provider to null", () => {
    const parsed = storeConfigWithTemplateSchema.parse(rawStoreConfig);
    expect(parsed.analytics.provider).toBeNull();
  });
});

describe("identitySchema — optional ogImage (M4 Integrations)", () => {
  it("accepts identity without ogImage", () => {
    expect(identitySchema.safeParse(validConfig.identity).success).toBe(true);
  });

  it("accepts identity with ogImage", () => {
    const result = identitySchema.safeParse({ ...validConfig.identity, ogImage: "/og.png" });
    expect(result.success).toBe(true);
  });
});

describe("href scheme allow-list — config values land in DOM attributes (M4-R5 security)", () => {
  it.each([
    ["javascript scheme", "javascript:alert(1)"],
    ["mixed-case evasion", "JaVaScRiPt:alert(1)"],
    ["whitespace evasion", "jav\tascript:alert(1)"],
    ["data URL", "data:text/html,<script>alert(1)</script>"],
    ["vbscript scheme", "vbscript:msgbox(1)"],
  ])("template link href rejects %s", (_label, href) => {
    const result = templateLinkSchema.safeParse({ label: "x", href });
    expect(result.success).toBe(false);
    const messages = (result.success ? [] : result.error.issues).map((issue) => issue.message);
    expect(messages.join("\n")).toContain("other URL schemes are not allowed");
  });

  it.each([
    ["relative path", "/about"],
    ["fragment", "#terms"],
    ["https", "https://example.com"],
    ["http", "http://example.com"],
    ["mailto", "mailto:hi@example.com"],
    ["tel", "tel:+60123456789"],
  ])("template link href accepts %s", (_label, href) => {
    expect(templateLinkSchema.safeParse({ label: "x", href }).success).toBe(true);
  });

  it("announcement href, logo src, and social href all carry the same guard", () => {
    expect(
      templateHeaderSchema.safeParse({
        announcement: { message: "zz", href: "javascript:alert(1)" },
      }).success,
    ).toBe(false);
    expect(
      templateHeaderSchema.safeParse({
        logo: { src: "javascript:alert(1)", alt: "Shop" },
      }).success,
    ).toBe(false);
    expect(
      templateFooterSchema.safeParse({
        social: [{ network: "X", href: "javascript:alert(1)" }],
      }).success,
    ).toBe(false);
  });
});
