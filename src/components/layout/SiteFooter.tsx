// CORE — do not edit in forks.
// Site footer (spec §7; shell FIXED-TEMPLATE, all link content CONFIG-SLOT).
// Desktop ≥1024: expanded link columns. Mobile/tablet <1024: the same groups
// render as AccordionSection rows (spec §7.2; the 768–1024 band takes the
// accordion — columns need desktop width).
import type { TemplateFooterGroup, TemplateLink, TemplateSocialLink } from "../types";

import { AccordionSection } from "../primitives";

export interface SiteFooterProps {
  /** Link groups (spec §7.3 — e.g. About, Customer service, Resources). */
  groups: TemplateFooterGroup[];
  social: TemplateSocialLink[];
  legalLinks: TemplateLink[];
  /** Optional support phone shown in the legal bar (spec §7.4). */
  phone?: string;
  /** Copyright / disclaimer line. */
  legalText?: string;
}

export function SiteFooter({ groups, social, legalLinks, phone, legalText }: SiteFooterProps) {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-50">
      {/* TODO(post-v1): email-capture block mounts here, above the link
          groups — deferred by adjudication rows 8–9 (no marketing
          integration); the newsletter popup is likewise not scaffolded. */}

      {/* Desktop columns (≥1024 only, spec §7.1/§7.2). */}
      <div className="hidden gap-brand p-brand lg:grid lg:grid-cols-4">
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide">{group.title}</h3>
            <ul className="flex flex-col gap-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-sm text-neutral-600 hover:text-primary">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* Mobile/tablet accordion (<1024 only, spec §7.2). */}
      <div className="px-brand lg:hidden">
        {groups.map((group) => (
          <AccordionSection key={group.title} title={group.title}>
            <ul className="flex flex-col gap-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </AccordionSection>
        ))}
      </div>

      <div className="border-t border-neutral-200 p-brand text-center">
        {social.length > 0 ? (
          <ul className="mb-2 flex justify-center gap-brand">
            {social.map((item) => (
              <li key={item.href}>
                {/* Inline glyphs — no icon dependency; networks without a
                    glyph fall back to their text label. */}
                <a
                  href={item.href}
                  aria-label={item.network}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-600 hover:text-primary"
                >
                  <SocialGlyph network={item.network} />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-xs text-neutral-500">
          {legalLinks.map((link) => (
            <a key={link.href} href={link.href} className="mx-1 underline">
              {link.label}
            </a>
          ))}
          {phone ? <span className="mx-1">☎ {phone}</span> : null}
        </p>
        {legalText ? <p className="mt-1 text-xs text-neutral-400">{legalText}</p> : null}
      </div>
    </footer>
  );
}

/** Minimal inline SVG glyphs keyed by (case-insensitive) network name. */
function SocialGlyph({ network }: { network: string }) {
  const key = network.toLowerCase();
  if (key.includes("facebook")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3V11H9v3h2.3v7h2.2Z" />
      </svg>
    );
  }
  if (key.includes("instagram")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <circle cx="12" cy="12" r="3.5" />
        <circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes("youtube")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M21.6 8.2a2.4 2.4 0 0 0-1.7-1.7C18.4 6 12 6 12 6s-6.4 0-7.9.5A2.4 2.4 0 0 0 2.4 8.2 25 25 0 0 0 2 12a25 25 0 0 0 .4 3.8 2.4 2.4 0 0 0 1.7 1.7c1.5.5 7.9.5 7.9.5s6.4 0 7.9-.5a2.4 2.4 0 0 0 1.7-1.7A25 25 0 0 0 22 12a25 25 0 0 0-.4-3.8ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    );
  }
  if (key.includes("tiktok")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M16.6 5.8A4.8 4.8 0 0 1 15.5 3h-3v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.8a5.6 5.6 0 1 0 4.8 5.6V9.9a7.7 7.7 0 0 0 4.5 1.4v-3a4.8 4.8 0 0 1-3.4-2.5Z" />
      </svg>
    );
  }
  if (key.includes("whatsapp")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 16.2a7.2 7.2 0 0 1-3.7-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.2 7.2 0 1 1 12 19.2Zm4-5.4c-.2-.1-1.3-.6-1.5-.7-.2-.1-.3-.1-.5.1l-.7.9c-.1.2-.2.2-.4.1a5.9 5.9 0 0 1-2.9-2.5c-.2-.4.2-.4.6-1.1 0-.2 0-.3-.1-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3 2.4 2.4 0 0 0-.8 1.8 4.2 4.2 0 0 0 .9 2.2 9.6 9.6 0 0 0 3.7 3.3 4.2 4.2 0 0 0 2.6.5 2.2 2.2 0 0 0 1.4-1c.2-.4.2-.8.1-.9l-.2-.6Z" />
      </svg>
    );
  }
  return <span className="text-xs">{network}</span>;
}
