// CORE — do not edit in forks.
// SEO metadata tests (M4-R3). The metadata export from layout.tsx is
// evaluated at module load time from storeConfig, so we control the config
// mock and use dynamic imports with vi.resetModules() to test both the
// ogImage-present and ogImage-absent cases.
import { afterEach, describe, expect, it, vi } from "vitest";

const baseConfig = {
  identity: {
    name: "Zzshop",
    description: "Zzdescription",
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
  analytics: { provider: null as null },
  showcase: { catalogRouteLabel: "services" },
  features: { inquiryForm: true },
  support: { chatdaddy: { enabled: false } },
};

function mockConfig(overrides: Record<string, unknown> = {}) {
  const config = { ...baseConfig, ...overrides };
  vi.doMock("@/lib/config", () => ({
    storeConfig: config,
    themeStyle: () => ({}),
  }));
  vi.doMock("@/lib/config/fonts", () => ({
    resolveBrandFont: () => ({ className: "", styleVars: {} }),
  }));
  vi.doMock("@/lib/catalog", () => ({
    getCategories: vi.fn().mockResolvedValue([]),
    CatalogUnavailableError: class extends Error {},
  }));
  vi.doMock("@/components/layout", () => ({
    SiteShell: ({ children }: { children: unknown }) => children,
  }));
  vi.doMock("@/components/layout/AnalyticsSlot", () => ({
    AnalyticsSlot: () => null,
  }));
  vi.doMock("@/components/types", () => ({}));
}

afterEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("metadata — default shape", () => {
  it("title.default uses storeConfig.identity.name", async () => {
    mockConfig();
    const { metadata } = await import("../layout");
    expect(metadata.title).toBeDefined();
    if (typeof metadata.title === "object" && metadata.title !== null) {
      expect((metadata.title as { default: string }).default).toBe("Zzshop");
    }
  });

  it("description uses storeConfig.identity.description", async () => {
    mockConfig();
    const { metadata } = await import("../layout");
    expect(metadata.description).toBe("Zzdescription");
  });

  it("openGraph.siteName matches storeConfig.identity.name", async () => {
    mockConfig();
    const { metadata } = await import("../layout");
    expect(metadata.openGraph?.siteName).toBe("Zzshop");
  });
});

describe("metadata — openGraph images", () => {
  it("includes images when identity.ogImage is configured", async () => {
    mockConfig({
      identity: { ...baseConfig.identity, ogImage: "/zz-og.png" },
    });
    const { metadata } = await import("../layout");
    expect(metadata.openGraph?.images).toBeDefined();
    const images = metadata.openGraph?.images;
    if (Array.isArray(images)) {
      expect(images.length).toBeGreaterThan(0);
      const first = images[0];
      const url = typeof first === "string" ? first : (first as { url: string }).url;
      expect(url).toBe("/zz-og.png");
    }
  });

  it("has no images when identity.ogImage is absent", async () => {
    mockConfig();
    const { metadata } = await import("../layout");
    const images = metadata.openGraph?.images;
    expect(images === undefined || (Array.isArray(images) && images.length === 0)).toBe(true);
  });
});
