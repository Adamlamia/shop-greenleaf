// CORE — do not edit in forks.
// Tailwind consumes theme tokens exclusively through CSS variables set by
// the theming pipeline (store.config.ts → src/lib/config/theme.ts +
// src/lib/config/fonts.ts → CSS variables on <html>). No brand color, font,
// radius, or spacing is hardcoded here or in any component — re-skinning a
// fork is a config-only change. Variable names must match theme.ts and
// src/styles/globals.css exactly.
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}", "./content/**/*.{md,mdx}"],
  theme: {
    extend: {
      colors: {
        // Resolved from CSS variables injected by src/lib/config/theme.ts
        primary: "var(--color-primary)",
        "primary-foreground": "var(--color-primary-foreground)",
        secondary: "var(--color-secondary)",
        accent: "var(--color-accent)",
        background: "var(--color-background)",
        foreground: "var(--color-foreground)",
        muted: "var(--color-muted)",
        border: "var(--color-border)",
        destructive: "var(--color-destructive)",
        ring: "var(--color-ring)",
      },
      borderRadius: {
        brand: "var(--radius-brand)",
      },
      fontFamily: {
        brand: "var(--font-brand)",
      },
      spacing: {
        // Brand rhythm unit → p-brand, gap-brand, py-brand, etc.
        brand: "var(--spacing-brand)",
      },
    },
  },
  plugins: [],
};

export default config;
