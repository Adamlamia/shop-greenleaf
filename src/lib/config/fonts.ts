// CORE — do not edit in forks.
// Brand font pipeline (M2 theming debt): theme.font → next/font.
//
// next/font requires literal, module-scope loader calls (the compiler
// downloads and self-hosts font files at build time), so truly dynamic
// loading from config is impossible by design. Core therefore ships a
// registry of supported fonts; the config value selects one. If a fork
// requests a font outside the registry, we fall back to the system stack —
// the site never depends on a host-installed font.
//
// Each loader declares the SAME CSS variable (--font-brand); only the class
// for the configured font is applied to <html>, so exactly one definition
// is active. Adding a font to the registry is a core change by design
// (font files ship with the template, keeping forks upgrade-safe).
import { Inter, Montserrat, Poppins } from "next/font/google";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-brand" });
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", variable: "--font-brand" });
// Poppins is not a variable font — weights must be listed explicitly.
const poppins = Poppins({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-brand",
});

const registry: Record<string, { variable: string }> = {
  Inter: inter,
  Montserrat: montserrat,
  Poppins: poppins,
};

export interface BrandFont {
  /** Class applied to <html> when the font is registry-loaded ("" if not). */
  className: string;
  /** Fallback CSS variables when the font is not in the registry. */
  styleVars: Record<string, string>;
}

export function resolveBrandFont(fontName: string): BrandFont {
  const loaded = registry[fontName];
  if (loaded) {
    return { className: loaded.variable, styleVars: {} };
  }
  // Unknown font: progressive fallback — the raw name is honored only if the
  // visitor happens to have it; the design baseline is the system stack.
  return {
    className: "",
    styleVars: { "--font-brand": `${fontName}, system-ui, sans-serif` },
  };
}
