// CORE — do not edit in forks.
// Site footer (spec §7; shell FIXED-TEMPLATE, all link content CONFIG-SLOT).
// Desktop: expanded link columns. Mobile/tablet ≤768: the same groups render
// as AccordionSection rows (spec §7.2). This scaffold renders both variants
// statically; breakpoint switching is R3 work.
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

      {/* Desktop columns — TODO(M4-R3): show ≥1024 only (spec §7.1/§7.2). */}
      <div className="grid grid-cols-2 gap-brand p-brand md:grid-cols-4">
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

      {/* Mobile/tablet accordion — TODO(M4-R3): show ≤768 only and hide the
          column grid above; statically hidden so the scaffold renders once. */}
      <div className="hidden px-brand">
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
                {/* TODO(M4-R3): network icon glyphs (icon set decision). */}
                <a href={item.href} aria-label={item.network} className="text-sm underline">
                  {item.network}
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
