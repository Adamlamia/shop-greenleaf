// CORE — do not edit in forks.
// Value-prop strip (spec §8 row 8; CONFIG-SLOT — icons + copy per fork).
// Desktop ≥768: horizontal icon grid; mobile collapses the same items to
// AccordionSection rows (spec §2.1 section 2).
import type { TemplateValueProp } from "../types";

import { AccordionSection } from "../primitives";

export interface ValuePropStripProps {
  heading?: string;
  items: TemplateValueProp[];
}

export function ValuePropStrip({ heading, items }: ValuePropStripProps) {
  if (items.length === 0) return null;

  return (
    <section className="p-brand">
      {heading ? <h2 className="mb-brand text-center font-brand text-2xl font-semibold">{heading}</h2> : null}
      {/* Desktop grid (≥768). */}
      <ul className="hidden gap-brand md:grid md:grid-cols-4">
        {items.map((item) => (
          <li key={item.title} className="flex flex-col items-center gap-2 text-center">
            {item.icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.icon.src} alt={item.icon.alt} className="h-10 w-10" />
            ) : null}
            <h3 className="font-semibold">{item.title}</h3>
            <p className="text-sm text-neutral-600">{item.body}</p>
            {item.link ? (
              <a href={item.link.href} className="text-sm text-primary underline">
                {item.link.label}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
      {/* Mobile accordion (<768). */}
      <div className="md:hidden">
        {items.map((item) => (
          <AccordionSection key={item.title} title={item.title}>
            <p className="text-sm text-neutral-600">{item.body}</p>
            {item.link ? (
              <a href={item.link.href} className="mt-2 inline-block text-sm text-primary underline">
                {item.link.label}
              </a>
            ) : null}
          </AccordionSection>
        ))}
      </div>
    </section>
  );
}
