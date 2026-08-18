// CORE — do not edit in forks.
// Value-prop strip (spec §8 row 8; CONFIG-SLOT — icons + copy per fork).
// Desktop: horizontal icon row; mobile collapses to an accordion (R3).
import type { TemplateValueProp } from "../types";

export interface ValuePropStripProps {
  heading?: string;
  items: TemplateValueProp[];
}

export function ValuePropStrip({ heading, items }: ValuePropStripProps) {
  if (items.length === 0) return null;

  return (
    <section className="p-brand">
      {heading ? <h2 className="mb-brand text-center font-brand text-2xl font-semibold">{heading}</h2> : null}
      {/* TODO(M4-R3): responsive delta — mobile renders these items as
          AccordionSection rows instead of a grid (spec §2.1 section 2). */}
      <ul className="grid grid-cols-2 gap-brand md:grid-cols-4">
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
    </section>
  );
}
