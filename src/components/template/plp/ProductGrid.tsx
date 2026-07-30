// CORE — do not edit in forks.
// Product grid (spec §3.3; FIXED-TEMPLATE — density matrix 2/2/4 columns).
// Cards arrive as children so the grid stays decoupled from catalog types.
import type { ReactNode } from "react";

export interface ProductGridProps {
  children: ReactNode;
}

export function ProductGrid({ children }: ProductGridProps) {
  return (
    // TODO(M4-R3): full breakpoint matrix — 2 cols mobile / 2 tablet /
    // 4 desktop (3 when the future facet sidebar is open, spec §3.3).
    <div className="grid grid-cols-2 gap-brand p-brand">{children}</div>
  );
}
