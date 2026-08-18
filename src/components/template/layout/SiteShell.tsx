// CORE — do not edit in forks.
// Site shell — global chrome composing announcement bar, header, chip row,
// nav drawer, footer, and the ChatDaddy slot around page content (spec §1).
// Purely presentational: every prop is display data prepared by the routes
// in R3; the shell owns no state and reads no config directly.
import type { ReactNode } from "react";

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
  header: SiteHeaderProps;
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
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar {...announcement} />
      <SiteHeader {...header} />
      <CategoryChipRow categories={categoryChips} />
      {/* TODO(M4-R3): drawer open state lives in a client boundary wired to
          the header hamburger; statically closed in the scaffold. */}
      <NavDrawer open={false} navItems={header.navItems} utilityLinks={announcement.utilityLinks} />
      <main className="flex-1">{children}</main>
      <SiteFooter {...footer} />
      <ChatWidgetSlot {...chatWidget} />
    </div>
  );
}
