// CORE — do not edit in forks.
// Simple nav dropdown (adjudication row 2: simple dropdown from the category
// tree — the Polywood mega-menu with lifestyle image + promo cards is
// TODO(post-v1) and gets no component). Static scaffold: the panel is
// rendered inline under its trigger; hover/focus reveal arrives in R3.
import type { TemplateNavItem } from "../types";

export interface NavDropdownProps {
  item: TemplateNavItem;
}

export function NavDropdown({ item }: NavDropdownProps) {
  return (
    <div className="relative">
      <a href={item.href} className="whitespace-nowrap py-2 text-sm font-semibold uppercase tracking-wide">
        {item.label}
      </a>
      {item.children && item.children.length > 0 ? (
        // TODO(M4-R3): reveal on hover/focus with open-state management;
        // hidden statically so the scaffold renders collapsed.
        <div className="absolute left-0 top-full z-40 hidden min-w-48 border border-neutral-200 bg-white p-brand shadow-md">
          <ul className="flex flex-col gap-2">
            {item.children.map((child) => (
              <li key={child.href}>
                <a href={child.href} className="text-sm text-neutral-700 hover:text-primary">
                  {child.label}
                </a>
              </li>
            ))}
          </ul>
          {/* TODO(post-v1): mega-menu upgrade — lifestyle image column and
              promo cards (spec §1.3) once a promo content source exists. */}
        </div>
      ) : null}
    </div>
  );
}
