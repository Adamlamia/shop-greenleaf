// CORE — do not edit in forks.
// Numbered pagination (spec §3.5; FIXED-TEMPLATE — server-driven, no
// infinite scroll observed on the reference). Pure links: each page is a
// href so pagination works without JS.
export interface PaginationBarProps {
  pageCount: number;
  currentPage: number;
  /** Builds the href for a page number (route owns the URL shape). */
  pageHref: (page: number) => string;
}

export function PaginationBar({ pageCount, currentPage, pageHref }: PaginationBarProps) {
  if (pageCount <= 1) return null;

  // Windowed page list for large counts: 1 … 4 5 6 … 20.
  const pages = windowedPages(pageCount, currentPage);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2 p-brand">
      {currentPage > 1 ? (
        <a
          href={pageHref(currentPage - 1)}
          aria-label="Previous page"
          className="rounded-brand border border-neutral-300 px-3 py-1 text-sm"
        >
          ←
        </a>
      ) : null}
      {pages.map((page, index) =>
        page === "gap" ? (
          <span key={`gap-${index}`} aria-hidden className="px-1 text-sm text-neutral-400">
            …
          </span>
        ) : (
          <a
            key={page}
            href={pageHref(page)}
            aria-current={page === currentPage ? "page" : undefined}
            className={
              page === currentPage
                ? "rounded-brand bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground"
                : "rounded-brand border border-neutral-300 px-3 py-1 text-sm"
            }
          >
            {page}
          </a>
        ),
      )}
      {currentPage < pageCount ? (
        <a
          href={pageHref(currentPage + 1)}
          aria-label="Next page"
          className="rounded-brand border border-neutral-300 px-3 py-1 text-sm"
        >
          →
        </a>
      ) : null}
    </nav>
  );
}

/** First, last, and current±1 stay visible; runs collapse to a gap. */
function windowedPages(pageCount: number, currentPage: number): (number | "gap")[] {
  const visible = new Set([1, pageCount, currentPage - 1, currentPage, currentPage + 1]);
  const result: (number | "gap")[] = [];
  for (let page = 1; page <= pageCount; page += 1) {
    if (visible.has(page)) {
      result.push(page);
    } else if (result[result.length - 1] !== "gap") {
      result.push("gap");
    }
  }
  return result;
}
