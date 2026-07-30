// CORE — do not edit in forks.
// Press quote row (spec §8 row 15; CONFIG-SLOT — optional section, quotes
// per fork). Renders nothing without quotes.
import type { TemplatePressQuote } from "../types";

export interface PressQuoteRowProps {
  quotes: TemplatePressQuote[];
}

export function PressQuoteRow({ quotes }: PressQuoteRowProps) {
  if (quotes.length === 0) return null;

  return (
    <section className="bg-neutral-50 p-brand">
      {/* TODO(M4-R3): responsive delta — single-quote carousel on mobile,
          row of quotes on desktop (spec §2.2). */}
      <ul className="flex flex-col justify-center gap-brand md:flex-row">
        {quotes.map((quote) => (
          <li key={quote.outlet} className="max-w-sm text-center">
            <p className="text-sm font-semibold uppercase tracking-wide">{quote.outlet}</p>
            <blockquote className="mt-2 text-neutral-600">“{quote.quote}”</blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}
