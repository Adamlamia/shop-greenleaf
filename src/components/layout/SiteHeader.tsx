// CORE — do not edit in forks.
// Site header shell (spec §1.1–§1.2; mapping "Header shell" = FIXED-TEMPLATE).
// Desktop ≥1024: logo row + nav row. Mobile/tablet: hamburger / centered
// logo / actions (spec §1.2). Sticky with a condensed state once the page
// scrolls (spec §10). Wishlist/account/cart are OUT-OF-SCOPE (external
// payments, no auth) and have no slots.
"use client";

import { useEffect, useState } from "react";

import Image from "next/image";

import type { TemplateImage, TemplateNavItem } from "../types";

import { NavDropdown } from "./NavDropdown";

export interface SiteHeaderProps {
  /** Resolved logo asset; alt carries the store name (config-driven). */
  logo?: TemplateImage;
  /** Text wordmark fallback when the fork ships no logo asset. */
  storeName: string;
  homeHref: string;
  /** Top-level nav tree (category-driven — CONFIG/DB data). */
  navItems: TemplateNavItem[];
  /** Opens the mobile NavDrawer (state owned by SiteShell). */
  onMenuOpen?: () => void;
}

export function SiteHeader({ logo, storeName, homeHref, navItems, onMenuOpen }: SiteHeaderProps) {
  // Condensed scroll state (spec §10): chrome shrinks once the page scrolls.
  const [condensed, setCondensed] = useState(false);

  useEffect(() => {
    const onScroll = () => setCondensed(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div
        className={`flex items-center justify-between gap-brand px-brand transition-[padding] duration-200 motion-reduce:transition-none ${
          condensed ? "py-1.5" : "py-3"
        }`}
      >
        <div className="flex flex-1 items-center">
          {/* Mobile/tablet-only hamburger — desktop uses the nav row below. */}
          <button type="button" aria-label="Open menu" onClick={onMenuOpen} className="px-2 text-xl lg:hidden">
            ☰
          </button>
        </div>

        <a href={homeHref} className="flex items-center">
          {logo ? (
            <Image
              src={logo.src}
              alt={logo.alt}
              width={logo.width ?? 160}
              height={logo.height ?? 40}
              unoptimized
              className={`w-auto transition-[height] duration-200 motion-reduce:transition-none ${
                condensed ? "h-6" : "h-8"
              }`}
            />
          ) : (
            <span className="font-brand text-lg font-bold">{storeName}</span>
          )}
        </a>

        <div className="flex flex-1 items-center justify-end gap-brand">
          {/* TODO(post-v1): header search (pill + suggestion panel, spec §1.4)
              — deferred by adjudication rows 3–4; this slot is its mount point. */}
        </div>
      </div>

      {/* Desktop-only nav row; mobile gets the CategoryChipRow + NavDrawer
          instead (spec §1.2). */}
      <nav aria-label="Primary" className="hidden justify-center gap-brand px-brand lg:flex">
        {navItems.map((item) => (
          <NavDropdown key={item.href} item={item} />
        ))}
      </nav>
    </header>
  );
}
