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

import { contentImageUrl, getLandingContent, landingContentSchema } from "@/lib/content";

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
