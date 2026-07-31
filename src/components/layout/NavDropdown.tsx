// CORE — do not edit in forks.
// Simple nav dropdown (adjudication row 2: simple dropdown from the category
// tree — the Polywood mega-menu with lifestyle image + promo cards is
// TODO(post-v1) and gets no component). Panel reveals on hover/focus and
// closes on Escape or focus leaving the item.
"use client";

import { useState } from "react";

import type { TemplateNavItem } from "../types";

export interface NavDropdownProps {
  item: TemplateNavItem;
}

export function NavDropdown({ item }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const hasChildren = Boolean(item.children && item.children.length > 0);

  if (!hasChildren) {
    return (
      <a href={item.href} className="whitespace-nowrap py-2 text-sm font-semibold uppercase tracking-wide">
        {item.label}
      </a>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <a
        href={item.href}
        aria-haspopup="true"
        aria-expanded={open}
        className="whitespace-nowrap py-2 text-sm font-semibold uppercase tracking-wide"
      >
        {item.label}
      </a>
      <div
        className={`absolute left-0 top-full z-40 min-w-48 border border-neutral-200 bg-white p-brand shadow-md ${
          open ? "block" : "hidden"
        }`}
      >
        <ul className="flex flex-col gap-2">
          {item.children?.map((child) => (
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
    </div>
  );
}
