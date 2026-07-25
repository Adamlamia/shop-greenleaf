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
import { themeStyle, themeToCssVariables } from "../theme";

const CONTRACT = [
  "--color-primary",
  "--color-primary-foreground",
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
  it("emits exactly the 4 non-font contract variables (no extras, no drift)", () => {
    const emitted = Object.keys(themeToCssVariables(sampleTheme)).sort();
    const expected = CONTRACT.filter((name) => name !== "--font-brand").sort();
    expect(emitted).toEqual(expected);
  });

  it("maps each token to its configured value verbatim", () => {
    expect(themeToCssVariables(sampleTheme)).toEqual({
      "--color-primary": "#123456",
      "--color-primary-foreground": "#ffffff",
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
