// CORE — do not edit in forks.
// Site shell — global chrome composing announcement bar, header, chip row,
// nav drawer, footer, and the ChatDaddy slot around page content (spec §1).
// Client boundary solely for the drawer open state wiring the header
// hamburger to the mobile NavDrawer; all display data still arrives as
// props prepared by the routes.
"use client";

import { useState, type ReactNode } from "react";

import type { AnnouncementBarProps } from "./AnnouncementBar";
import type { SiteFooterProps } from "./SiteFooter";
import type { SiteHeaderProps } from "./SiteHeader";
import type { ChatWidgetSlotProps } from "./ChatWidgetSlot";
import type { TemplateLink } from "../types";

import { AnnouncementBar } from "./AnnouncementBar";
import { CategoryChipRow } from "./CategoryChipRow";
import { ChatWidgetSlot } from "./ChatWidgetSlot";
import { NavDrawer } from "./NavDrawer";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export interface SiteShellProps {
  announcement: AnnouncementBarProps;
  header: Omit<SiteHeaderProps, "onMenuOpen">;
  /** Mobile category chips (spec §1.2); empty array hides the row. */
  categoryChips: TemplateLink[];
  footer: SiteFooterProps;
  chatWidget: ChatWidgetSlotProps;
  children: ReactNode;
}

export function SiteShell({
  announcement,
  header,
  categoryChips,
  footer,
  chatWidget,
  children,
}: SiteShellProps) {
  // Drawer open state — the client boundary wiring the header hamburger to
  // the mobile NavDrawer (spec §1.3).
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar {...announcement} />
      <SiteHeader {...header} onMenuOpen={() => setDrawerOpen(true)} />
      <CategoryChipRow categories={categoryChips} />
      <NavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={header.navItems}
        utilityLinks={announcement.utilityLinks}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter {...footer} />
      <ChatWidgetSlot {...chatWidget} />
    </div>
  );
}
