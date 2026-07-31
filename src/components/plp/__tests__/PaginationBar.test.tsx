// M4-R4 — PaginationBar windowing math.
//
// The R3 report flagged this as untested: the window (first, last, current±1,
// gaps collapsing the runs) had no unit coverage. These tests pin the exact
// page sequence for small/large counts at first/middle/last positions, plus
// the prev/next affordances and the pure-link (works-without-JS) contract.
import { describe, expect, it } from "vitest";

import { PaginationBar } from "../PaginationBar";

import { renderHtml, visibleText } from "../../__tests__/helpers";

const href = (page: number) => `/zzcatalog?page=${page}`;

/** The rendered page sequence, with "…" standing in for a collapsed run. */
function sequence(pageCount: number, currentPage: number): string {
  return visibleText(
    <PaginationBar pageCount={pageCount} currentPage={currentPage} pageHref={href} />,
  )
    .replace(/←|→/g, "")
    .trim();
}

describe("PaginationBar — collapse rules", () => {
  it("renders nothing for a single page", () => {
    expect(renderHtml(<PaginationBar pageCount={1} currentPage={1} pageHref={href} />)).toBe("");
  });

  it("renders nothing for an empty result set (pageCount 0)", () => {
    expect(renderHtml(<PaginationBar pageCount={0} currentPage={1} pageHref={href} />)).toBe("");
  });
});

describe("PaginationBar — windowing across counts and positions", () => {
  it.each([
    // pageCount, currentPage, expected visible sequence
    [2, 1, "1 2"],
    [2, 2, "1 2"],
    [3, 1, "1 2 3"],
    [3, 2, "1 2 3"],
    [3, 3, "1 2 3"],
    [4, 1, "1 2 … 4"],
    [4, 2, "1 2 3 4"],
    [4, 3, "1 2 3 4"],
    [4, 4, "1 … 3 4"],
    [5, 1, "1 2 … 5"],
    // 5 pages with current=3 needs no gaps at all: {1, last, 2, 3, 4} covers
    // every page, so both runs are empty.
    [5, 3, "1 2 3 4 5"],
    [5, 5, "1 … 4 5"],
    [9, 1, "1 2 … 9"],
    [9, 5, "1 … 4 5 6 … 9"],
    [9, 9, "1 … 8 9"],
    [20, 1, "1 2 … 20"],
    [20, 2, "1 2 3 … 20"],
    [20, 10, "1 … 9 10 11 … 20"],
    [20, 19, "1 … 18 19 20"],
    [20, 20, "1 … 19 20"],
  ])("pageCount %i at page %i renders %s", (pageCount, currentPage, expected) => {
    expect(sequence(pageCount, currentPage)).toBe(expected);
  });

  it("never renders two adjacent gaps", () => {
    for (let currentPage = 1; currentPage <= 30; currentPage += 1) {
      expect(sequence(30, currentPage)).not.toContain("… …");
    }
  });

  it("always keeps the first and last page reachable", () => {
    for (let currentPage = 1; currentPage <= 12; currentPage += 1) {
      const html = renderHtml(
        <PaginationBar pageCount={12} currentPage={currentPage} pageHref={href} />,
      );
      expect(html).toContain(href(1));
      expect(html).toContain(href(12));
    }
  });
});

describe("PaginationBar — current page and prev/next affordances", () => {
  it("marks exactly one link as the current page", () => {
    const html = renderHtml(<PaginationBar pageCount={9} currentPage={5} pageHref={href} />);
    expect(html.split('aria-current="page"').length - 1).toBe(1);
    expect(html).toContain(`href="${href(5)}" aria-current="page"`);
  });

  it("omits the previous link on the first page", () => {
    const html = renderHtml(<PaginationBar pageCount={9} currentPage={1} pageHref={href} />);
    expect(html).not.toContain('aria-label="Previous page"');
    expect(html).toContain('aria-label="Next page"');
  });

  it("omits the next link on the last page", () => {
    const html = renderHtml(<PaginationBar pageCount={9} currentPage={9} pageHref={href} />);
    expect(html).toContain('aria-label="Previous page"');
    expect(html).not.toContain('aria-label="Next page"');
  });

  it("points prev/next at the neighbouring pages", () => {
    const html = renderHtml(<PaginationBar pageCount={9} currentPage={5} pageHref={href} />);
    expect(html).toContain(`href="${href(4)}" aria-label="Previous page"`);
    expect(html).toContain(`href="${href(6)}" aria-label="Next page"`);
  });
});

describe("PaginationBar — no-JS contract", () => {
  it("renders every page as a real link inside a labelled nav, with no buttons", () => {
    const html = renderHtml(<PaginationBar pageCount={9} currentPage={5} pageHref={href} />);
    expect(html).toContain('<nav aria-label="Pagination"');
    expect(html).not.toContain("<button");
    // gaps are decorative only
    expect(html).toContain('aria-hidden="true"');
  });

  it("delegates the URL shape entirely to the route-supplied pageHref", () => {
    const html = renderHtml(
      <PaginationBar pageCount={3} currentPage={2} pageHref={(page) => `/zz/${page}?sort=name`} />,
    );
    expect(html).toContain('href="/zz/1?sort=name"');
    expect(html).toContain('href="/zz/3?sort=name"');
  });
});
