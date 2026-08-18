// CORE — do not edit in forks.
// Site header shell (spec §1.1–§1.2; mapping "Header shell" = FIXED-TEMPLATE).
// Desktop: logo row + nav row. Mobile: hamburger / centered logo / actions
// (spec §1.2) — the responsive split is R3 work; this scaffold renders one
// row that both breakpoints will specialize from. Wishlist/account/cart are
// OUT-OF-SCOPE (external payments, no auth) and have no slots.
import type { TemplateImage, TemplateNavItem } from "../types";

import { NavDropdown } from "./NavDropdown";

export interface SiteHeaderProps {
  /** Resolved logo asset; alt carries the store name (config-driven). */
  logo: TemplateImage;
  homeHref: string;
  /** Top-level nav tree (category-driven — CONFIG/DB data, wired in R3). */
  navItems: TemplateNavItem[];
}

export function SiteHeader({ logo, homeHref, navItems }: SiteHeaderProps) {
  return (
    // TODO(M4-R3): sticky positioning with condensed scroll state (spec §10).
    <header className="border-b border-neutral-200 bg-white">
      <div className="flex items-center justify-between gap-brand px-brand py-3">
        {/* TODO(M4-R3): mobile-only hamburger button opening NavDrawer. */}
        <button type="button" aria-label="Open menu" className="px-2 text-xl">
          ☰
        </button>

        <a href={homeHref} className="flex items-center">
          {/* Logo is a fork asset served via the content route — plain <img>
              keeps the scaffold free of next/image sizing decisions.
              TODO(M4-R3): swap to next/image with config-declared dimensions. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo.src} alt={logo.alt} className="h-8 w-auto" />
        </a>

        <div className="flex items-center gap-brand">
          {/* TODO(post-v1): header search (pill + suggestion panel, spec §1.4)
              — deferred by adjudication rows 3–4; this slot is its mount point. */}
        </div>
      </div>

      <nav aria-label="Primary" className="flex justify-center gap-brand px-brand">
        {/* TODO(M4-R3): responsive delta — this row is desktop-only; mobile
            gets the CategoryChipRow + NavDrawer instead (spec §1.2). */}
        {navItems.map((item) => (
          <NavDropdown key={item.href} item={item} />
        ))}
      </nav>
    </header>
  );
}
