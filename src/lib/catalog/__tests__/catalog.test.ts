// CORE — do not edit in forks.
// Unit tests for the catalog data-access layer (M2 test round).
//
// The Prisma client is mocked at the module boundary (@/lib/db) — the whole
// client, never partway through the layer — so no database, container, or
// network is involved and the suite passes with Postgres down.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  category: { findMany: vi.fn() },
  product: { findMany: vi.fn(), findFirst: vi.fn() },
}));

// Structured logger mocked at the module boundary — the single logging hook
// since chain #7 collapsed the legacy console.error (report #6 §5b).
const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/log", () => ({ logger: loggerMock }));

import {
  CatalogUnavailableError,
  MAX_CATALOG_ROWS,
  getCategories,
  getFeaturedProducts,
  getProductBySlug,
  getProductSlugs,
  getProducts,
} from "@/lib/catalog";

// Obviously-fake driver failure; resembles real driver output (host,
// credentials) precisely to prove none of it leaks. Not a real secret.
const DRIVER_ERROR = new Error(
  "connect ECONNREFUSED postgresql://user:fake-password@localhost:5432/db",
);

let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  // Regression guard for the chain-#7 collapse: the catalog layer must not
  // write through console.* anymore — only the structured logger.
  consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  expect(consoleErrorSpy).not.toHaveBeenCalled();
  consoleErrorSpy.mockRestore();
});

describe("happy paths", () => {
  it("getCategories returns rows from the category select", async () => {
    const rows = [{ id: "c1", name: "Home Cleaning", slug: "home-cleaning" }];
    prismaMock.category.findMany.mockResolvedValue(rows);
    await expect(getCategories()).resolves.toEqual(rows);
  });

  it("getProducts without a category applies only the published filter", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);
    await getProducts();
    expect(prismaMock.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { published: true } }),
    );
  });

  it("getProducts with categorySlug adds the relation filter", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);
    await getProducts({ categorySlug: "home-cleaning" });
    expect(prismaMock.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { published: true, category: { slug: "home-cleaning" } },
      }),
    );
  });

  it("getFeaturedProducts limits via take", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);
    await getFeaturedProducts(3);
    expect(prismaMock.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 3 }),
    );
  });

  it("getProductSlugs maps rows to plain strings", async () => {
    prismaMock.product.findMany.mockResolvedValue([{ slug: "deep-cleaning" }, { slug: "carpet-care" }]);
    await expect(getProductSlugs()).resolves.toEqual(["deep-cleaning", "carpet-care"]);
  });

  // M2 review: no unbounded result sets — every list query carries the
  // backstop ceiling even though showcase catalogs never approach it.
  it("list queries all carry the MAX_CATALOG_ROWS backstop", async () => {
    prismaMock.category.findMany.mockResolvedValue([]);
    prismaMock.product.findMany.mockResolvedValue([]);
    await getCategories();
    await getProducts();
    await getProductSlugs();
    expect(prismaMock.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: MAX_CATALOG_ROWS }),
    );
    for (const call of prismaMock.product.findMany.mock.calls) {
      expect(call[0]).toEqual(expect.objectContaining({ take: MAX_CATALOG_ROWS }));
    }
  });
});

describe("getProductBySlug — unknown slug", () => {
  it("resolves null (the 404 signal), never throws", async () => {
    prismaMock.product.findFirst.mockResolvedValue(null);
    await expect(getProductBySlug("no-such-slug")).resolves.toBeNull();
    // Unpublished items must be invisible: the filter is part of the query.
    expect(prismaMock.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: "no-such-slug", published: true } }),
    );
  });
});

describe("withCatalog sanitization (via public queries)", () => {
  it("converts a driver error into CatalogUnavailableError", async () => {
    prismaMock.product.findFirst.mockRejectedValue(DRIVER_ERROR);
    await expect(getProductBySlug("deep-cleaning")).rejects.toBeInstanceOf(
      CatalogUnavailableError,
    );
  });

  it("never leaks driver internals into the sanitized error", async () => {
    prismaMock.category.findMany.mockRejectedValue(DRIVER_ERROR);
    const caught = await getCategories().then(
      () => null,
      (error: unknown) => error as CatalogUnavailableError,
    );
    expect(caught).toBeInstanceOf(CatalogUnavailableError);
    expect(caught?.message).toBe("Catalog data is temporarily unavailable.");
    expect(caught?.message).not.toContain("ECONNREFUSED");
    expect(caught?.message).not.toContain("fake-password");
    expect(caught?.message).not.toContain("5432");
  });

  it("invokes the structured logging hook on failure", async () => {
    prismaMock.product.findMany.mockRejectedValue(DRIVER_ERROR);
    await expect(getProducts()).rejects.toBeInstanceOf(CatalogUnavailableError);
    // Rewritten in chain #7 (report #6 §5b): the pinned console.error call
    // collapsed into the structured line — same single-call guarantee.
    expect(loggerMock.error).toHaveBeenCalledTimes(1);
    expect(loggerMock.error).toHaveBeenCalledWith("catalog.query_failed", {
      message: DRIVER_ERROR.message,
    });
  });

  it("sanitizes non-Error throwables too", async () => {
    prismaMock.category.findMany.mockRejectedValue("raw string failure");
    await expect(getCategories()).rejects.toBeInstanceOf(CatalogUnavailableError);
    expect(loggerMock.error).toHaveBeenCalledWith("catalog.query_failed", {
      message: "raw string failure",
    });
  });
});
