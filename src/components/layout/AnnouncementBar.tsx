// CORE — do not edit in forks.
// Announcement bar + optional utility links (spec §1.1 row 1; adjudication
// row 1: utility links are a CONFIG-SLOT array — the links half collapses
// when the fork provides none, and the whole bar collapses without a message).
import type { TemplateLink } from "../types";

export interface AnnouncementBarProps {
  message?: string;
  href?: string;
  /** Desktop utility links (right-aligned). Empty array → half not rendered. */
  utilityLinks: TemplateLink[];
}

export function AnnouncementBar({ message, href, utilityLinks }: AnnouncementBarProps) {
  if (!message && utilityLinks.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-brand bg-neutral-900 px-brand py-2 text-xs text-white md:justify-between">
      {/* Utility links are desktop-only; on mobile the message is centered
          alone (spec §1.2). */}
      <p className="flex-1 text-center">
        {message ? (
          href ? (
            <a href={href} className="underline">
              {message}
            </a>
          ) : (
            message
          )
        ) : null}
      </p>
      {utilityLinks.length > 0 ? (
        <nav aria-label="Utility" className="hidden gap-brand md:flex">
          {utilityLinks.map((link) => (
            <a key={link.href} href={link.href} className="whitespace-nowrap hover:underline">
              {link.label}
            </a>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
