// CORE — do not edit in forks.
// Icon pillars (spec §8 row 34; CONFIG-SLOT via the content-page section
// stack) — centered icon + title + body columns.
import type { TemplateValueProp } from "../types";

export interface IconPillarsProps {
  heading?: string;
  items: TemplateValueProp[];
}

export function IconPillars({ heading, items }: IconPillarsProps) {
  if (items.length === 0) return null;

  return (
    <section className="p-brand text-center">
      {heading ? <h2 className="mb-brand font-brand text-2xl font-semibold">{heading}</h2> : null}
      {/* TODO(M4-R3): responsive delta — pillars stack on mobile. */}
      <ul className="grid grid-cols-1 gap-brand md:grid-cols-3">
        {items.map((item) => (
          <li key={item.title} className="flex flex-col items-center gap-2">
            {item.icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.icon.src} alt={item.icon.alt} className="h-12 w-12" />
            ) : null}
            <h3 className="font-semibold">{item.title}</h3>
            <p className="text-sm text-neutral-600">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
