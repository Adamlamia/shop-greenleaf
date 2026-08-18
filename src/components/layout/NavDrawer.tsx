// CORE — do not edit in forks.
// Mobile navigation drawer (spec §1.3 mobile anatomy; FIXED-TEMPLATE row —
// content comes from the same nav tree as the desktop dropdowns). Built on
// the shared DrawerShell primitive. Items with children drill down into a
// second-level panel with a back header.
"use client";

import { useEffect, useState } from "react";

import type { TemplateLink, TemplateNavItem } from "../types";

import { DrawerShell } from "../primitives";

export interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  navItems: TemplateNavItem[];
  /** Utility links repeated at the drawer tail (spec §1.3). */
  utilityLinks: TemplateLink[];
}

export function NavDrawer({ open, onClose, navItems, utilityLinks }: NavDrawerProps) {
  // Drill-down state — the parent item whose children fill the panel.
  const [activeItem, setActiveItem] = useState<TemplateNavItem | null>(null);

  // Reset the drill-down whenever the drawer closes.
  useEffect(() => {
    if (!open) setActiveItem(null);
  }, [open]);

  return (
    <DrawerShell open={open} onClose={onClose} title="Menu">
      {/* TODO(post-v1): embedded search field at the drawer head — deferred
          with the header search (adjudication rows 3–4). */}
      {activeItem ? (
        <nav aria-label="Mobile">
          <button
            type="button"
            onClick={() => setActiveItem(null)}
            className="flex w-full items-center gap-2 border-b border-neutral-200 py-brand font-semibold uppercase tracking-wide"
          >
            <span aria-hidden>←</span> {activeItem.label}
          </button>
          <ul className="flex flex-col">
            <li className="border-b border-neutral-200">
              <a href={activeItem.href} className="block py-brand text-sm font-semibold" onClick={onClose}>
                View all
              </a>
            </li>
            {activeItem.children?.map((child) => (
              <li key={child.href} className="border-b border-neutral-200">
                <a href={child.href} className="block py-brand text-sm" onClick={onClose}>
                  {child.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : (
        <nav aria-label="Mobile">
          <ul className="flex flex-col">
            {navItems.map((item) => (
              <li key={item.href} className="border-b border-neutral-200">
                {item.children && item.children.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveItem(item)}
                    className="flex w-full items-center justify-between py-brand font-semibold uppercase tracking-wide"
                  >
                    {item.label}
                    <span aria-hidden>→</span>
                  </button>
                ) : (
                  <a
                    href={item.href}
                    className="block py-brand font-semibold uppercase tracking-wide"
                    onClick={onClose}
                  >
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
      {utilityLinks.length > 0 ? (
        <ul className="mt-brand flex flex-col gap-2">
          {utilityLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="text-sm text-neutral-600" onClick={onClose}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </DrawerShell>
  );
}
