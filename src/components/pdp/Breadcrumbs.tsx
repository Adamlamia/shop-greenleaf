// CORE — do not edit in forks.
// Breadcrumb trail (spec §5.1 section 1; FIXED-TEMPLATE — trail derives
// from the catalog hierarchy). The last item is the current page.
import type { TemplateLink } from "../types";

export interface BreadcrumbsProps {
  trail: TemplateLink[];
}

export function Breadcrumbs({ trail }: BreadcrumbsProps) {
  if (trail.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="px-brand py-2 text-sm text-neutral-500">
      <ol className="flex flex-wrap items-center gap-1">
        {trail.map((item, index) => {
          const isLast = index === trail.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-1">
              {isLast ? (
                <span aria-current="page" className="text-neutral-900">
                  {item.label}
                </span>
              ) : (
                <>
                  <a href={item.href} className="hover:text-primary hover:underline">
                    {item.label}
                  </a>
                  <span aria-hidden>/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
