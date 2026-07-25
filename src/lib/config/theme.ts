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

/** Maps validated theme tokens to the CSS variable contract. */
export function themeToCssVariables(theme: ThemeConfig): Record<string, string> {
  return {
    "--color-primary": theme.primary,
    "--color-primary-foreground": theme.primaryForeground,
    "--radius-brand": theme.radius,
    "--spacing-brand": theme.spacing,
    // TODO(M4): extend token coverage further (full color scale, typography
    // sizes) as showcase polish demands — §9 theming-depth risk.
  };
}

/** Serializes the variable map to an inline style object for the root layout. */
export function themeStyle(theme: ThemeConfig): CSSProperties {
  return themeToCssVariables(theme) as CSSProperties;
}
