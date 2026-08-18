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
      {/* Mobile: CSS scroll-snap single-quote carousel; desktop ≥768: static
          centered row (spec §2.2). */}
      <ul className="flex snap-x snap-mandatory gap-brand overflow-x-auto md:justify-center md:overflow-visible">
        {quotes.map((quote) => (
          <li key={quote.outlet} className="w-full shrink-0 snap-center text-center md:w-auto md:max-w-sm">
            <p className="text-sm font-semibold uppercase tracking-wide">{quote.outlet}</p>
            <blockquote className="mt-2 text-neutral-600">“{quote.quote}”</blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}
