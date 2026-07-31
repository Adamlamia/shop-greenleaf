// CORE — do not edit in forks.
// File-based content loader for the customization surface at /content.
//
// Format choice: JSON (not MDX/frontmatter) — zero extra dependencies,
// parsed directly into Zod for boundary validation (frontmatter would need
// a parser dependency and still end up as an untyped object). Rich-text
// marketing content can revisit MDX in M4 if showcase polish demands it.
import { promises as fs } from "fs";
import path from "path";

import { z } from "zod";

import { storeConfig } from "@/lib/config";

const CONTENT_ROOT = path.join(process.cwd(), "content");

/* ------------------------------------------------------------------ */
/* Landing content — schema is the contract forks author against       */
/* ------------------------------------------------------------------ */
export const landingContentSchema = z.object({
  hero: z.object({
    title: z.string().min(1, '"hero.title" is required'),
    subtitle: z.string().min(1, '"hero.subtitle" is required'),
    ctaLabel: z.string().min(1, '"hero.ctaLabel" is required'),
    /** Optional image file name inside content/images/. */
    image: z.string().optional(),
    /** Optional eyebrow/badge line above the headline (M4 template). */
    eyebrow: z.string().optional(),
  }),
  sections: z.array(
    z.object({
      heading: z.string().min(1, '"sections[].heading" is required'),
      body: z.string().min(1, '"sections[].body" is required'),
    }),
  ),
  /* ---------------- M4 template slots — all optional so pre-M4 landing
     files validate unchanged; an absent slot collapses its section. ---- */
  /** Value-prop strip items (icon file in content/images/ + copy). */
  valueProps: z
    .array(
      z.object({
        icon: z.string().optional(),
        title: z.string().min(1, '"valueProps[].title" is required'),
        body: z.string().min(1, '"valueProps[].body" is required'),
      }),
    )
    .optional(),
  /** Editorial split blocks (image + copy, alternating media side). */
  editorialBlocks: z
    .array(
      z.object({
        image: z.string().optional(),
        eyebrow: z.string().optional(),
        heading: z.string().min(1, '"editorialBlocks[].heading" is required'),
        body: z.string().min(1, '"editorialBlocks[].body" is required'),
        ctaLabel: z.string().optional(),
        ctaHref: z.string().optional(),
        mediaSide: z.enum(["left", "right"]).optional(),
      }),
    )
    .optional(),
  /** Press quote row (optional section — outlet + quote per entry). */
  pressQuotes: z
    .array(
      z.object({
        outlet: z.string().min(1, '"pressQuotes[].outlet" is required'),
        quote: z.string().min(1, '"pressQuotes[].quote" is required'),
      }),
    )
    .optional(),
  /** Static testimonials (scope adjudication: replace the review-backed
   *  carousel — no review system ships). */
  testimonials: z
    .array(
      z.object({
        quote: z.string().min(1, '"testimonials[].quote" is required'),
        name: z.string().min(1, '"testimonials[].name" is required'),
        rating: z
          .number()
          .min(0, '"testimonials[].rating" must be between 0 and 5')
          .max(5, '"testimonials[].rating" must be between 0 and 5')
          .optional(),
        productLabel: z.string().optional(),
      }),
    )
    .optional(),
  /** Closing full-bleed banner above the footer. */
  closingBanner: z
    .object({
      image: z.string().optional(),
      headline: z.string().min(1, '"closingBanner.headline" is required'),
      ctaLabel: z.string().optional(),
      ctaHref: z.string().optional(),
    })
    .optional(),
});
export type LandingContent = z.infer<typeof landingContentSchema>;

/** Loads and validates the fork's landing content file. A malformed file
 *  fails loudly with a readable message (same philosophy as store.config). */
export async function getLandingContent(): Promise<LandingContent> {
  const file = path.join(CONTENT_ROOT, storeConfig.showcase.landingContentFile);
  let raw: unknown;
  try {
    raw = JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    throw new Error(
      `Landing content file "content/${storeConfig.showcase.landingContentFile}" is missing or not valid JSON.`,
    );
  }
  const parsed = landingContentSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  • ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(
      `Invalid landing content in "content/${storeConfig.showcase.landingContentFile}":\n${issues}`,
    );
  }
  return parsed.data;
}

/* ------------------------------------------------------------------ */
/* Content pages — generic marketing pages (M4 template, spec §4)      */
/* ------------------------------------------------------------------ */
// Section kinds mirror ContentPageTemplate's discriminated union; image
// fields are file names inside content/images/ (resolved by the route via
// contentImageUrl), keeping the JSON contract consistent with landing.json.
export const contentPageSchema = z.object({
  hero: z.object({
    title: z.string().min(1, '"hero.title" is required'),
    subtitle: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaHref: z.string().optional(),
    image: z.string().optional(),
    eyebrow: z.string().optional(),
  }),
  sections: z.array(
    z.discriminatedUnion("kind", [
      z.object({
        kind: z.literal("editorialSplit"),
        image: z.string().optional(),
        eyebrow: z.string().optional(),
        heading: z.string().min(1, '"sections[].heading" is required'),
        body: z.string().min(1, '"sections[].body" is required'),
        ctaLabel: z.string().optional(),
        ctaHref: z.string().optional(),
        mediaSide: z.enum(["left", "right"]).optional(),
      }),
      z.object({
        kind: z.literal("iconPillars"),
        heading: z.string().optional(),
        items: z.array(
          z.object({
            icon: z.string().optional(),
            title: z.string().min(1, '"sections[].items[].title" is required'),
            body: z.string().min(1, '"sections[].items[].body" is required'),
          }),
        ),
      }),
      z.object({
        kind: z.literal("stepCarousel"),
        heading: z.string().optional(),
        steps: z.array(
          z.object({
            image: z.string().optional(),
            label: z.string().min(1, '"sections[].steps[].label" is required'),
            body: z.string().min(1, '"sections[].steps[].body" is required'),
          }),
        ),
      }),
      z.object({
        kind: z.literal("quoteBlock"),
        photo: z.string().optional(),
        quote: z.string().min(1, '"sections[].quote" is required'),
        attribution: z.string().optional(),
      }),
      z.object({
        kind: z.literal("fullBleedBanner"),
        image: z.string().optional(),
        headline: z.string().min(1, '"sections[].headline" is required'),
        ctaLabel: z.string().optional(),
        ctaHref: z.string().optional(),
      }),
    ]),
  ),
});
export type ContentPageContent = z.infer<typeof contentPageSchema>;

/** Loads and validates a content page file (e.g. "about.json") from
 *  content/pages/. Same fail-loudly philosophy as getLandingContent. */
export async function getContentPage(file: string): Promise<ContentPageContent> {
  const fullPath = path.join(CONTENT_ROOT, "pages", file);
  let raw: unknown;
  try {
    raw = JSON.parse(await fs.readFile(fullPath, "utf8"));
  } catch {
    throw new Error(`Content page file "content/pages/${file}" is missing or not valid JSON.`);
  }
  const parsed = contentPageSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  • ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid content page in "content/pages/${file}":\n${issues}`);
  }
  return parsed.data;
}

/** Public URL for a fork image stored in content/images/ (served by the
 *  sanitized core route at src/app/api/content-images/). */
export function contentImageUrl(file: string): string {
  return `/api/content-images/${file}`;
}
