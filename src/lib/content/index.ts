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
  }),
  sections: z.array(
    z.object({
      heading: z.string().min(1, '"sections[].heading" is required'),
      body: z.string().min(1, '"sections[].body" is required'),
    }),
  ),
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

/** Public URL for a fork image stored in content/images/ (served by the
 *  sanitized core route at src/app/api/content-images/). */
export function contentImageUrl(file: string): string {
  return `/api/content-images/${file}`;
}
