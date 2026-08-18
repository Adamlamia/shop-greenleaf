// CORE — do not edit in forks.
// PLP toolbar — item count + sort dropdown (spec §3.1 section 5; mapping
// "Filter toolbar" = FIXED-TEMPLATE). Adjudication row 11: sort only —
// price/name/newest over existing fields; facet filters are deferred and
// mount into FilterPanelSlot, not here. Client boundary: the select
// navigates by rewriting the sort searchParam (resets pagination).
"use client";

import { usePathname, useRouter } from "next/navigation";

import type { TemplateSortOption } from "../types";

export interface FilterToolbarProps {
  /** Total item count for the "N ITEMS" label. */
  itemCount: number;
  sortOptions: TemplateSortOption[];
  /** Currently selected sort value (server-driven via searchParams). */
  activeSort?: string;
}

export function FilterToolbar({ itemCount, sortOptions, activeSort }: FilterToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex items-center justify-between gap-brand border-y border-neutral-200 px-brand py-2">
      <p className="text-sm text-neutral-600">{itemCount} items</p>
      <div className="flex items-center gap-2">
        <label htmlFor="plp-sort" className="text-sm text-neutral-600">
          Sort by
        </label>
        <select
          id="plp-sort"
          value={activeSort ?? sortOptions[0]?.value}
          onChange={(event) => {
            const value = event.target.value;
            // Default sort drops the param; changing sort resets the page.
            const query = value === sortOptions[0]?.value ? "" : `?sort=${encodeURIComponent(value)}`;
            router.push(`${pathname}${query}`);
          }}
          className="rounded-brand border border-neutral-300 px-2 py-1 text-sm"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
