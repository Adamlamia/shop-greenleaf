// CORE — do not edit in forks.
// Unit tests for the /content landing loader (M2 test round).
//
// fs is mocked at the module boundary — no real /content read, so the
// suite is deterministic regardless of what a fork puts in that directory.
// The real (validated) storeConfig supplies landingContentFile, which keeps
// the error-message assertions honest against the sample config.
import { beforeEach, describe, expect, it, vi } from "vitest";

const readFileMock = vi.hoisted(() => vi.fn());

vi.mock("fs", () => ({ promises: { readFile: readFileMock } }));

import { contentImageUrl, contentPageSchema, getContentPage, getLandingContent, landingContentSchema } from "@/lib/content";

/* Valid fixture matching the documented landing contract — no secrets. */
const validLanding = {
  hero: {
    title: "Test hero title",
    subtitle: "Test hero subtitle",
    ctaLabel: "Browse",
    image: "hero.svg",
  },
  sections: [{ heading: "Why us", body: "Because tests." }],
};

beforeEach(() => {
  readFileMock.mockReset();
});

describe("getLandingContent — happy path", () => {
  it("parses a valid landing.json", async () => {
    readFileMock.mockResolvedValue(JSON.stringify(validLanding));
    await expect(getLandingContent()).resolves.toEqual(validLanding);
  });

  it("accepts a hero without the optional image", async () => {
    const { image: _omitted, ...hero } = validLanding.hero;
    readFileMock.mockResolvedValue(JSON.stringify({ ...validLanding, hero }));
    const content = await getLandingContent();
    expect(content.hero.image).toBeUndefined();
  });
});

describe("getLandingContent — file-level failures are readable", () => {
  it("missing file → readable error naming the content file, not a raw ENOENT", async () => {
    const enoent = Object.assign(new Error("ENOENT: no such file or directory"), {
      code: "ENOENT",
    });
    readFileMock.mockRejectedValue(enoent);
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toContain('content/landing.json');
    expect(error?.message).toContain("missing or not valid JSON");
    expect(error?.message).not.toContain("ENOENT");
  });

  it("malformed JSON → same readable error, not a SyntaxError leak", async () => {
    readFileMock.mockResolvedValue("{ this is not json");
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("missing or not valid JSON");
    expect(error?.name).not.toBe("SyntaxError");
  });
});

describe("getLandingContent — schema violations name the offending path", () => {
  it("wrong-typed hero.title is rejected with its path", async () => {
    readFileMock.mockResolvedValue(
      JSON.stringify({ ...validLanding, hero: { ...validLanding.hero, title: 123 } }),
    );
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("Invalid landing content");
    expect(error?.message).toContain("hero.title");
  });

  it("a section missing its body is rejected with the indexed path", async () => {
    readFileMock.mockResolvedValue(
      JSON.stringify({ ...validLanding, sections: [{ heading: "No body here" }] }),
    );
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("sections.0.body");
  });

  it("missing sections array is rejected", async () => {
    readFileMock.mockResolvedValue(JSON.stringify({ hero: validLanding.hero }));
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("sections");
  });

  it("a non-object root is rejected with the '(root)' label", async () => {
    readFileMock.mockResolvedValue("[]"); // valid JSON, wrong shape at the root
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("(root)");
  });
});

describe("landingContentSchema (direct)", () => {
  it("rejects an empty hero title", () => {
    const result = landingContentSchema.safeParse({
      ...validLanding,
      hero: { ...validLanding.hero, title: "" },
    });
    expect(result.success).toBe(false);
  });
});

describe("contentImageUrl", () => {
  it("maps a bare file name to the sanitized image route", () => {
    expect(contentImageUrl("hero.svg")).toBe("/api/content-images/hero.svg");
  });
});

/* ==================================================================== */
/* M4-R4 test round — the M4 template content slots                      */
/*                                                                      */
/* landing.json grew optional slots in M4 (value props, editorial        */
/* blocks, press quotes, testimonials, closing banner). Two contracts    */
/* matter: a pre-M4 file still validates (every slot absent →            */
/* undefined, never an invented empty array), and a malformed slot is    */
/* rejected with the offending path so a fork can find it.               */
/* ==================================================================== */

/** Reads schema issues as "path: message" lines, mirroring loader output. */
function issueLines(result: ReturnType<typeof landingContentSchema.safeParse>): string[] {
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

describe("landingContentSchema — M4 slots are optional and never invented", () => {
  it("a pre-M4 landing file (hero + sections only) still validates", () => {
    const result = landingContentSchema.safeParse(validLanding);
    expect(issueLines(result)).toEqual([]);
  });

  it.each(["valueProps", "editorialBlocks", "pressQuotes", "testimonials", "closingBanner"] as const)(
    "an absent %s slot stays undefined (the template collapses the section)",
    (slot) => {
      const parsed = landingContentSchema.parse(validLanding);
      expect(parsed[slot]).toBeUndefined();
    },
  );

  it("an explicitly empty slot array is preserved as empty (not dropped)", () => {
    const parsed = landingContentSchema.parse({ ...validLanding, testimonials: [], pressQuotes: [] });
    expect(parsed.testimonials).toEqual([]);
    expect(parsed.pressQuotes).toEqual([]);
  });
});

describe("landingContentSchema — testimonial rating bounds (0–5)", () => {
  const withRating = (rating: unknown) => ({
    ...validLanding,
    testimonials: [{ quote: "Great work.", name: "Test Person", rating }],
  });

  it.each([0, 2.5, 5])("accepts an in-range rating of %s", (rating) => {
    expect(landingContentSchema.safeParse(withRating(rating)).success).toBe(true);
  });

  it.each([-1, 5.1, 6, 9, 100])("rejects an out-of-range rating of %s", (rating) => {
    expect(landingContentSchema.safeParse(withRating(rating)).success).toBe(false);
  });

  it("names the indexed path and the readable bound in the message", () => {
    const result = landingContentSchema.safeParse(withRating(9));
    expect(issueLines(result)).toEqual([
      'testimonials.0.rating: "testimonials[].rating" must be between 0 and 5',
    ]);
  });

  it("an omitted rating is valid — the stars simply do not render", () => {
    const parsed = landingContentSchema.parse({
      ...validLanding,
      testimonials: [{ quote: "Great work.", name: "Test Person" }],
    });
    expect(parsed.testimonials?.[0]?.rating).toBeUndefined();
  });

  it("a non-numeric rating is rejected (no string coercion)", () => {
    expect(landingContentSchema.safeParse(withRating("5")).success).toBe(false);
  });

  it("the loader surfaces an out-of-range rating with the content file name", async () => {
    readFileMock.mockResolvedValue(JSON.stringify(withRating(9)));
    const error = await getLandingContent().then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain('content/landing.json');
    expect(error?.message).toContain("testimonials.0.rating");
    expect(error?.message).toContain("must be between 0 and 5");
  });
});

describe("landingContentSchema — editorialBlocks[].mediaSide", () => {
  const withMediaSide = (mediaSide: unknown) => ({
    ...validLanding,
    editorialBlocks: [{ heading: "Our approach", body: "Copy here.", mediaSide }],
  });

  it.each(["left", "right"])('accepts the enum value "%s"', (mediaSide) => {
    expect(landingContentSchema.safeParse(withMediaSide(mediaSide)).success).toBe(true);
  });

  it.each(["center", "LEFT", "top", "", 0, true])("rejects the malformed mediaSide %j", (mediaSide) => {
    expect(landingContentSchema.safeParse(withMediaSide(mediaSide)).success).toBe(false);
  });

  it("names the indexed mediaSide path when it is malformed", () => {
    const result = landingContentSchema.safeParse(withMediaSide("center"));
    expect(issueLines(result).join("\n")).toContain("editorialBlocks.0.mediaSide");
  });

  it("an omitted mediaSide is valid — the route defaults it to 'left'", () => {
    const parsed = landingContentSchema.parse({
      ...validLanding,
      editorialBlocks: [{ heading: "Our approach", body: "Copy here." }],
    });
    expect(parsed.editorialBlocks?.[0]?.mediaSide).toBeUndefined();
  });

  it("an editorial block missing its body is rejected with the indexed path", () => {
    const result = landingContentSchema.safeParse({
      ...validLanding,
      editorialBlocks: [{ heading: "Our approach" }],
    });
    expect(issueLines(result).join("\n")).toContain("editorialBlocks.0.body");
  });
});

describe("landingContentSchema — remaining M4 slot contracts", () => {
  it("a press quote missing its outlet is rejected with the authored message", () => {
    const result = landingContentSchema.safeParse({
      ...validLanding,
      pressQuotes: [{ outlet: "", quote: "Excellent." }],
    });
    expect(issueLines(result).join("\n")).toContain('"pressQuotes[].outlet" is required');
  });

  it("a closing banner without a headline is rejected", () => {
    const result = landingContentSchema.safeParse({
      ...validLanding,
      closingBanner: { ctaLabel: "Book now", ctaHref: "/services" },
    });
    expect(issueLines(result).join("\n")).toContain("closingBanner.headline");
  });

  it("a value prop missing its body is rejected with the authored message", () => {
    const result = landingContentSchema.safeParse({
      ...validLanding,
      valueProps: [{ title: "Insured", body: "" }],
    });
    expect(issueLines(result).join("\n")).toContain('"valueProps[].body" is required');
  });
});

/* ------------------------------------------------------------------ */
/* Content pages (/about) — the section-stack discriminated union      */
/* ------------------------------------------------------------------ */
const validContentPage = {
  hero: { title: "About us" },
  sections: [
    { kind: "editorialSplit", heading: "Our story", body: "Copy.", mediaSide: "right" },
    { kind: "iconPillars", items: [{ title: "Trained", body: "Vetted staff." }] },
    { kind: "stepCarousel", steps: [{ label: "Book", body: "Pick a slot." }] },
    { kind: "quoteBlock", quote: "Spotless.", attribution: "A customer" },
    { kind: "fullBleedBanner", headline: "Ready?" },
  ],
};

describe("contentPageSchema — the /about section stack", () => {
  it("accepts a page using every section kind", () => {
    const result = contentPageSchema.safeParse(validContentPage);
    expect(result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)).toEqual([]);
  });

  it("accepts a hero with only a title (every other hero field is optional)", () => {
    expect(contentPageSchema.safeParse({ hero: { title: "About" }, sections: [] }).success).toBe(true);
  });

  it("rejects an unknown section kind on the discriminator", () => {
    const result = contentPageSchema.safeParse({
      hero: { title: "About" },
      sections: [{ kind: "videoHero", headline: "Nope" }],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((i) => i.path.join(".")).join("\n")).toContain("sections.0.kind");
    }
  });

  it("rejects a section whose kind-specific field is missing", () => {
    const result = contentPageSchema.safeParse({
      hero: { title: "About" },
      sections: [{ kind: "quoteBlock" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed mediaSide inside a content-page editorialSplit", () => {
    const result = contentPageSchema.safeParse({
      hero: { title: "About" },
      sections: [{ kind: "editorialSplit", heading: "H", body: "B", mediaSide: "center" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("getContentPage — failures name the page file", () => {
  it("parses a valid page file", async () => {
    readFileMock.mockResolvedValue(JSON.stringify(validContentPage));
    await expect(getContentPage("about.json")).resolves.toEqual(validContentPage);
  });

  it("a missing file reports the pages/ path, not a raw ENOENT", async () => {
    readFileMock.mockRejectedValue(Object.assign(new Error("ENOENT"), { code: "ENOENT" }));
    const error = await getContentPage("about.json").then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain("content/pages/about.json");
    expect(error?.message).toContain("missing or not valid JSON");
    expect(error?.message).not.toContain("ENOENT");
  });

  it("a schema violation reports the page file and the offending path", async () => {
    readFileMock.mockResolvedValue(
      JSON.stringify({ hero: { title: "About" }, sections: [{ kind: "quoteBlock", quote: "" }] }),
    );
    const error = await getContentPage("about.json").then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.message).toContain('Invalid content page in "content/pages/about.json"');
    expect(error?.message).toContain("sections.0.quote");
  });
});
