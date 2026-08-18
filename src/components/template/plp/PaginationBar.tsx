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

  // TODO(M4-R3): windowing for large page counts (1 … 4 5 6 … 20) and
  // prev/next arrows; the scaffold renders the full number row.
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <nav aria-label="Pagination" className="flex justify-center gap-2 p-brand">
      {pages.map((page) => (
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
      ))}
    </nav>
  );
}
