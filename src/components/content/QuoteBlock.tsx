// CORE — do not edit in forks.
// Quote block (spec §8 row 36; CONFIG-SLOT via the content-page section
// stack) — large pull-quote with optional photo + attribution.
import type { TemplateImage } from "../types";

export interface QuoteBlockProps {
  photo?: TemplateImage;
  quote: string;
  attribution?: string;
}

export function QuoteBlock({ photo, quote, attribution }: QuoteBlockProps) {
  return (
    <section className="flex flex-col items-center gap-brand bg-neutral-50 p-brand text-center">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={photo.alt} className="h-16 w-16 rounded-full object-cover" />
      ) : null}
      <blockquote className="max-w-prose font-brand text-2xl">“{quote}”</blockquote>
      {attribution ? <p className="text-sm text-neutral-500">— {attribution}</p> : null}
    </section>
  );
}
