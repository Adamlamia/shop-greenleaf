// CORE — do not edit in forks.
// Theming pipeline: store.config.ts theme tokens → CSS variables.
// The variables emitted here are consumed by src/styles/globals.css and
// tailwind.config.ts — the three files must stay in lockstep. Components
// must only ever use Tailwind utilities or var(--*) — never a hardcoded
// brand value.
//
// NOTE: --font-brand is NOT injected here. Fonts are wired through
// src/lib/config/fonts.ts (next/font pipeline) so the font file is
// self-hosted at build time instead of depending on host-installed fonts.
import type { CSSProperties } from "react";

import type { ThemeConfig } from "./schema";

/* ------------------------------------------------------------------ */
/* Hex ↔ HSL conversion helpers (for auto-derivation from primary)     */
/* ------------------------------------------------------------------ */

/** Parses a 3- or 6-digit hex color string into [R, G, B] (0–255). */
function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Converts an RGB triple (0–255) to [hue (0–360), saturation (0–1), lightness (0–1)]. */
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s, l];
}

/** Converts a hue (0–360), saturation (0–1), lightness (0–1) back to a #rrggbb string. */
function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * Math.max(0, Math.min(1, color)))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * Derives a semantic color token from a primary hex color.
 *
 * Derivation strategy:
 * - secondary:   primary hue, saturation ×0.7, lightness → 60%
 * - accent:      primary hue + 30° shift, full saturation, 45% lightness
 * - background:  primary hue, saturation ×0.15, lightness → 97%
 * - foreground:  primary hue, saturation ×0.6, lightness → 20%
 * - muted:       primary hue, saturation ×0.15, lightness → 93%
 * - border:      primary hue, saturation ×0.25, lightness → 87%
 * - destructive: fixed #DC2626 (universal red, not primary-derived)
 * - ring:        same as primary
 */
export function deriveTokenFromPrimary(primary: string, token: string): string {
  if (token === "destructive") return "#DC2626";
  if (token === "ring") return primary;

  const [r, g, b] = hexToRgb(primary);
  const [h, s, l] = rgbToHsl(r, g, b);

  switch (token) {
    case "secondary":
      return hslToHex(h, s * 0.7, 0.6);
    case "accent":
      return hslToHex(h + 30, s, 0.45);
    case "background":
      return hslToHex(h, s * 0.15, 0.97);
    case "foreground":
      return hslToHex(h, s * 0.6, 0.2);
    case "muted":
      return hslToHex(h, s * 0.15, 0.93);
    case "border":
      return hslToHex(h, s * 0.25, 0.87);
    default:
      return primary;
  }
}

/** Maps validated theme tokens to the CSS variable contract. */
export function themeToCssVariables(theme: ThemeConfig): Record<string, string> {
  return {
    "--color-primary": theme.primary,
    "--color-primary-foreground": theme.primaryForeground,
    "--color-secondary": theme.secondary ?? deriveTokenFromPrimary(theme.primary, "secondary"),
    "--color-accent": theme.accent ?? deriveTokenFromPrimary(theme.primary, "accent"),
    "--color-background":
      theme.background ?? deriveTokenFromPrimary(theme.primary, "background"),
    "--color-foreground":
      theme.foreground ?? deriveTokenFromPrimary(theme.primary, "foreground"),
    "--color-muted": theme.muted ?? deriveTokenFromPrimary(theme.primary, "muted"),
    "--color-border": theme.border ?? deriveTokenFromPrimary(theme.primary, "border"),
    "--color-destructive":
      theme.destructive ?? deriveTokenFromPrimary(theme.primary, "destructive"),
    "--color-ring": theme.ring ?? deriveTokenFromPrimary(theme.primary, "ring"),
    "--radius-brand": theme.radius,
    "--spacing-brand": theme.spacing,
  };
}

/** Serializes the variable map to an inline style object for the root layout. */
export function themeStyle(theme: ThemeConfig): CSSProperties {
  return themeToCssVariables(theme) as CSSProperties;
}
