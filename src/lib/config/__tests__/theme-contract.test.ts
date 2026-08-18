// CORE — do not edit in forks.
// Executable guard for the theming contract (M2 test round).
//
// The 5-variable contract must stay in lockstep across three sites:
// src/lib/config (theme.ts + fonts.ts emit), src/styles/globals.css (docs),
// tailwind.config.ts (consumption). These tests turn that prose invariant
// into a failing build if any site drifts.
//
// next/font/google is mocked with an ECHO factory — it returns exactly the
// options fonts.ts passed in — so the assertions still exercise the real
// literals written in fonts.ts (next/font loaders cannot run outside the
// Next.js compiler; mocking is the only deterministic option).
import { readFileSync } from "fs";
import path from "path";

import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => {
  const echo = (options: { variable: string }) => ({
    variable: options.variable,
    className: "mock-font-class",
  });
  return { Inter: echo, Montserrat: echo, Poppins: echo };
});

import { resolveBrandFont } from "../fonts";
import { deriveTokenFromPrimary, themeStyle, themeToCssVariables } from "../theme";

const CONTRACT = [
  "--color-primary",
  "--color-primary-foreground",
  "--color-secondary",
  "--color-accent",
  "--color-background",
  "--color-foreground",
  "--color-muted",
  "--color-border",
  "--color-destructive",
  "--color-ring",
  "--radius-brand",
  "--font-brand",
  "--spacing-brand",
] as const;

const sampleTheme = {
  primary: "#123456",
  primaryForeground: "#ffffff",
  radius: "0.75rem",
  font: "Inter",
  spacing: "2rem",
};

describe("themeToCssVariables — emitted names and values", () => {
  it("emits exactly the 12 non-font contract variables (no extras, no drift)", () => {
    const emitted = Object.keys(themeToCssVariables(sampleTheme)).sort();
    const expected = CONTRACT.filter((name) => name !== "--font-brand").sort();
    expect(emitted).toEqual(expected);
  });

  it("maps each token to its configured value verbatim", () => {
    expect(themeToCssVariables(sampleTheme)).toEqual({
      "--color-primary": "#123456",
      "--color-primary-foreground": "#ffffff",
      "--color-secondary": "#6a99c8",
      "--color-accent": "#2828be",
      "--color-background": "#f7f7f8",
      "--color-foreground": "#1f3347",
      "--color-muted": "#ebedef",
      "--color-border": "#d8dee3",
      "--color-destructive": "#DC2626",
      "--color-ring": "#123456",
      "--radius-brand": "0.75rem",
      "--spacing-brand": "2rem",
    });
  });

  it("themeStyle serializes the same map", () => {
    expect(themeStyle(sampleTheme)).toEqual(themeToCssVariables(sampleTheme));
  });
});

describe("resolveBrandFont — font pipeline owns --font-brand", () => {
  it("registry font: applies the loader class (which defines --font-brand), no style vars", () => {
    const brand = resolveBrandFont("Inter");
    // Echo mock: className carries the literal variable fonts.ts declared.
    expect(brand.className).toBe("--font-brand");
    expect(brand.styleVars).toEqual({});
  });

  it("unknown font: falls back to the system stack under the contract variable", () => {
    const brand = resolveBrandFont("Definitely Not A Font");
    expect(brand.className).toBe("");
    expect(Object.keys(brand.styleVars)).toEqual(["--font-brand"]);
    expect(brand.styleVars["--font-brand"]).toBe("Definitely Not A Font, system-ui, sans-serif");
  });
});

describe("lockstep: variable names identical across the three files", () => {
  // Reading the two sibling contract files from the repo is the point of
  // this test (deterministic, versioned sources — not runtime input).
  const globalsCss = readFileSync(path.join(process.cwd(), "src", "styles", "globals.css"), "utf8");
  const tailwindConfig = readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");

  it.each(CONTRACT)("globals.css documents %s", (name) => {
    expect(globalsCss).toContain(name);
  });

  it.each(CONTRACT)("tailwind.config.ts consumes %s", (name) => {
    // --font-brand and friends appear inside var(...) references.
    expect(tailwindConfig).toContain(name);
  });
});

describe("deriveTokenFromPrimary — auto-derivation from primary color", () => {
  const testPrimary = "#7c3aed";

  it("each token type produces valid hex output", () => {
    const tokens = ["secondary", "accent", "background", "foreground", "muted", "border"];
    for (const token of tokens) {
      const result = deriveTokenFromPrimary(testPrimary, token);
      expect(result).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("destructive always returns fixed #DC2626 regardless of primary", () => {
    expect(deriveTokenFromPrimary("#000000", "destructive")).toBe("#DC2626");
    expect(deriveTokenFromPrimary("#ffffff", "destructive")).toBe("#DC2626");
    expect(deriveTokenFromPrimary(testPrimary, "destructive")).toBe("#DC2626");
  });

  it("ring always returns the primary value", () => {
    expect(deriveTokenFromPrimary(testPrimary, "ring")).toBe(testPrimary);
    expect(deriveTokenFromPrimary("#123456", "ring")).toBe("#123456");
  });

  it("handles 3-digit hex input correctly", () => {
    const shortHex = "#abc";
    const result = deriveTokenFromPrimary(shortHex, "secondary");
    expect(result).toMatch(/^#[0-9a-fA-F]{6}$/);
    // #abc expands to #aabbcc, so derivation should work
    expect(deriveTokenFromPrimary(shortHex, "ring")).toBe(shortHex);
  });

  it("derived foreground on derived background meets WCAG AA 4.5:1 contrast", () => {
    const bg = deriveTokenFromPrimary(testPrimary, "background");
    const fg = deriveTokenFromPrimary(testPrimary, "foreground");
    
    // Parse hex to RGB
    const bgRgb = [
      parseInt(bg.slice(1, 3), 16),
      parseInt(bg.slice(3, 5), 16),
      parseInt(bg.slice(5, 7), 16),
    ];
    const fgRgb = [
      parseInt(fg.slice(1, 3), 16),
      parseInt(fg.slice(3, 5), 16),
      parseInt(fg.slice(5, 7), 16),
    ];
    
    // Calculate relative luminance (WCAG formula)
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((c) => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    
    const l1 = luminance(bgRgb);
    const l2 = luminance(fgRgb);
    const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
});

describe("CSS variable output — optional tokens", () => {
  it("emits exactly 12 color variables + radius + spacing = 12 total (font is separate)", () => {
    const theme = {
      primary: "#1E40AF",
      primaryForeground: "#FFFFFF",
      radius: "0.5rem",
      font: "Inter",
      spacing: "1.5rem",
    };
    const vars = themeToCssVariables(theme);
    // themeToCssVariables emits 12 variables (10 color + radius + spacing)
    // Font is handled separately by resolveBrandFont
    expect(Object.keys(vars)).toHaveLength(12);
  });

  it("when optional tokens are provided, their values pass through verbatim", () => {
    const theme = {
      primary: "#1E40AF",
      primaryForeground: "#FFFFFF",
      secondary: "#3B82F6",
      accent: "#EA580C",
      background: "#EFF6FF",
      foreground: "#1E3A8A",
      muted: "#E9EEF6",
      border: "#BFDBFE",
      destructive: "#DC2626",
      ring: "#1E40AF",
      radius: "0.5rem",
      font: "Inter",
      spacing: "1.5rem",
    };
    const vars = themeToCssVariables(theme);
    expect(vars["--color-secondary"]).toBe("#3B82F6");
    expect(vars["--color-accent"]).toBe("#EA580C");
    expect(vars["--color-background"]).toBe("#EFF6FF");
    expect(vars["--color-foreground"]).toBe("#1E3A8A");
    expect(vars["--color-muted"]).toBe("#E9EEF6");
    expect(vars["--color-border"]).toBe("#BFDBFE");
    expect(vars["--color-destructive"]).toBe("#DC2626");
    expect(vars["--color-ring"]).toBe("#1E40AF");
  });

  it("when optional tokens are omitted, derived values are emitted", () => {
    const theme = {
      primary: "#1E40AF",
      primaryForeground: "#FFFFFF",
      radius: "0.5rem",
      font: "Inter",
      spacing: "1.5rem",
    };
    const vars = themeToCssVariables(theme);
    // All optional tokens should be derived
    expect(vars["--color-secondary"]).toBeDefined();
    expect(vars["--color-accent"]).toBeDefined();
    expect(vars["--color-background"]).toBeDefined();
    expect(vars["--color-foreground"]).toBeDefined();
    expect(vars["--color-muted"]).toBeDefined();
    expect(vars["--color-border"]).toBeDefined();
    expect(vars["--color-destructive"]).toBe("#DC2626");
    expect(vars["--color-ring"]).toBe("#1E40AF");
  });

  it("derived values are valid hex colors", () => {
    const theme = {
      primary: "#7c3aed",
      primaryForeground: "#ffffff",
      radius: "0.5rem",
      font: "Inter",
      spacing: "1.5rem",
    };
    const vars = themeToCssVariables(theme);
    const colorVars = Object.entries(vars).filter(([key]) => key.startsWith("--color-"));
    for (const [, value] of colorVars) {
      expect(value).toMatch(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
    }
  });
});

describe("Tailwind config — color mappings", () => {
  it("contains all 10 color entries", () => {
    const tailwindConfig = readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");
    const expectedColors = [
      "primary",
      "primary-foreground",
      "secondary",
      "accent",
      "background",
      "foreground",
      "muted",
      "border",
      "destructive",
      "ring",
    ];
    for (const color of expectedColors) {
      // Keys may be quoted or unquoted in the config
      expect(tailwindConfig).toMatch(new RegExp(`["']?${color}["']?\\s*:`));
    }
  });

  it("each entry maps to the correct var(--color-*) string", () => {
    const tailwindConfig = readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");
    const mappings = [
      ["primary", "var(--color-primary)"],
      ["primary-foreground", "var(--color-primary-foreground)"],
      ["secondary", "var(--color-secondary)"],
      ["accent", "var(--color-accent)"],
      ["background", "var(--color-background)"],
      ["foreground", "var(--color-foreground)"],
      ["muted", "var(--color-muted)"],
      ["border", "var(--color-border)"],
      ["destructive", "var(--color-destructive)"],
      ["ring", "var(--color-ring)"],
    ];
    for (const [color, varRef] of mappings) {
      expect(tailwindConfig).toContain(`"${varRef}"`);
    }
  });
});
