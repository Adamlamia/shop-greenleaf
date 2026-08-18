// CORE — do not edit in forks.
// Product grid (spec §3.3; FIXED-TEMPLATE — density matrix 2/2/3/4 columns
// across mobile/tablet/laptop/desktop).
// Cards arrive as children so the grid stays decoupled from catalog types.
import type { ReactNode } from "react";

export interface ProductGridProps {
  children: ReactNode;
}

export function ProductGrid({ children }: ProductGridProps) {
  return (
    // 2 cols mobile / 2 tablet / 3 laptop / 4 desktop (spec §3.3; the
    // laptop tier also fits the future facet-sidebar-open state).
    <div className="grid grid-cols-2 gap-brand p-brand lg:grid-cols-3 xl:grid-cols-4">{children}</div>
  );
}
