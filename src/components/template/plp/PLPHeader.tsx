// CORE — do not edit in forks.
// PLP header — H1 + intro + optional hero image (spec §3.1 sections 2–3;
// FIXED-TEMPLATE — content comes from the category record).
import type { TemplateImage } from "../types";

export interface PLPHeaderProps {
  title: string;
  intro?: string;
  image?: TemplateImage;
}

export function PLPHeader({ title, intro, image }: PLPHeaderProps) {
  return (
    <header className="p-brand">
      {image ? (
        <div className="relative mb-brand aspect-[21/9] overflow-hidden rounded-brand bg-neutral-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
        </div>
      ) : null}
      <h1 className="font-brand text-3xl font-bold">{title}</h1>
      {intro ? <p className="mt-2 max-w-prose text-neutral-600">{intro}</p> : null}
      {/* TODO(post-v1): featured-collections chip row + carousel (spec §3.1
          section 4) — deferred by adjudication row 10 (needs a
          sub-collection curation model). */}
    </header>
  );
}
