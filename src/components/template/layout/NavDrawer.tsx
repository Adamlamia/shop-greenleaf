// CORE — do not edit in forks.
// Mobile navigation drawer (spec §1.3 mobile anatomy; FIXED-TEMPLATE row —
// content comes from the same nav tree as the desktop dropdowns). Built on
// the shared DrawerShell primitive. Drill-down navigation is R3 behavior.
import type { TemplateLink, TemplateNavItem } from "../types";

import { DrawerShell } from "../primitives";

export interface NavDrawerProps {
  open: boolean;
  navItems: TemplateNavItem[];
  /** Utility links repeated at the drawer tail (spec §1.3). */
  utilityLinks: TemplateLink[];
}

export function NavDrawer({ open, navItems, utilityLinks }: NavDrawerProps) {
  return (
    <DrawerShell open={open} title="Menu">
      {/* TODO(post-v1): embedded search field at the drawer head — deferred
          with the header search (adjudication rows 3–4). */}
      <nav aria-label="Mobile">
        <ul className="flex flex-col">
          {navItems.map((item) => (
            <li key={item.href} className="border-b border-neutral-200">
              {/* TODO(M4-R3): drill-down into children (second-level panel
                  with back header) instead of a flat link. */}
              <a href={item.href} className="block py-brand font-semibold uppercase tracking-wide">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {utilityLinks.length > 0 ? (
        <ul className="mt-brand flex flex-col gap-2">
          {utilityLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="text-sm text-neutral-600">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </DrawerShell>
  );
}
