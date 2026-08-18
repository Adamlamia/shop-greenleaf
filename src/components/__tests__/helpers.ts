// Shared render harness for the component contract suites (M4-R4).
//
// Why static markup and not a DOM: this repo installs no DOM environment
// (vitest.config.ts runs `environment: "node"`; jsdom / happy-dom /
// @testing-library are absent from package.json) and the round forbids new
// dependencies. react-dom/server is already installed, so every markup
// contract below is asserted on the server-rendered HTML of a component at
// its prop-determined initial state. Effects never run, which is exactly
// right for the white-label guarantees under test (what a fork's config
// does and does not put on the page).
//
// This file lives in __tests__/ but is not a *.test.ts(x) file, so the
// vitest `include` globs never collect it as a suite.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/** Server-renders a component to its initial-state HTML string. */
export function renderHtml(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

/** Text a reader/AT would encounter: tags stripped, entities decoded,
 *  whitespace collapsed. Attribute values (Tailwind classes, hrefs) are
 *  deliberately excluded so copy assertions never trip over class names. */
export function visibleText(node: ReactElement): string {
  return renderHtml(node)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Word tokens (≥3 letters) from the rendered copy — the unit the
 *  white-label leak guard compares against its fixture. */
export function copyTokens(node: ReactElement): string[] {
  const words = visibleText(node).match(/[A-Za-z][A-Za-z'’-]{2,}/g) ?? [];
  return words.map((word) => word.toLowerCase());
}

/** Counts occurrences of a substring in rendered markup. */
export function countOccurrences(html: string, needle: string): number {
  return html.split(needle).length - 1;
}

/** Demo-config / reference-teardown strings that must never appear in a
 *  component's output unless the fixture supplied them. A leak here means
 *  brand copy got hardcoded into a CORE component. */
export const DEMO_COPY_LEAKS = [
  "Aurora",
  "Polywood",
  "Sparkle",
  "Lorem",
  "ipsum",
  "placeholder",
  "example.com",
  "TODO",
  "FIXME",
  "storeforge",
];

/** Minimal, obviously-synthetic fixtures. Every string is a nonsense token
 *  so any leaked hardcoded copy stands out against it. */
export const FIXTURE = {
  link: { label: "Zzlink", href: "/zzlink" },
  image: { src: "/zzimg.svg", alt: "Zzalt" },
} as const;
