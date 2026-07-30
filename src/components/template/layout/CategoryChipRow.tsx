// CORE — do not edit in forks.
// Horizontally scrollable top-level category chips shown under the mobile
// header (spec §1.2; CONFIG-SLOT — chips derive from catalog categories).
import type { TemplateLink } from "../types";

export interface CategoryChipRowProps {
  categories: TemplateLink[];
}

export function CategoryChipRow({ categories }: CategoryChipRowProps) {
  if (categories.length === 0) return null;

  return (
    // TODO(M4-R3): responsive delta — render on mobile/tablet only; desktop
    // uses the header nav row instead (spec §1.2).
    <nav aria-label="Categories" className="flex gap-2 overflow-x-auto px-brand py-2">
      {categories.map((category) => (
        <a
          key={category.href}
          href={category.href}
          className="whitespace-nowrap rounded-brand border border-neutral-300 px-3 py-1 text-sm"
        >
          {category.label}
        </a>
      ))}
    </nav>
  );
}
