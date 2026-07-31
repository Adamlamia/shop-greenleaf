// CORE — do not edit in forks.
// PLP toolbar — item count + sort dropdown (spec §3.1 section 5; mapping
// "Filter toolbar" = FIXED-TEMPLATE). Adjudication row 11: sort only —
// price/name/newest over existing fields; facet filters are deferred and
// mount into FilterPanelSlot, not here.
import type { TemplateSortOption } from "../types";

export interface FilterToolbarProps {
  /** Total item count for the "N ITEMS" label. */
  itemCount: number;
  sortOptions: TemplateSortOption[];
  /** Currently selected sort value (server-driven via searchParams in R3). */
  activeSort?: string;
}

export function FilterToolbar({ itemCount, sortOptions, activeSort }: FilterToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-brand border-y border-neutral-200 px-brand py-2">
      <p className="text-sm text-neutral-600">{itemCount} items</p>
      <div className="flex items-center gap-2">
        <label htmlFor="plp-sort" className="text-sm text-neutral-600">
          Sort by
        </label>
        {/* TODO(M4-R3): onChange navigation updating the sort searchParam
            (client boundary); defaultValue keeps the scaffold uncontrolled. */}
        <select
          id="plp-sort"
          defaultValue={activeSort}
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
