// CORE — do not edit in forks.
// Editorial split — image + copy side-by-side (spec §8 row 14; CONFIG-SLOT
// via the landing section stack). mediaSide flips the columns.
import type { TemplateImage, TemplateLink } from "../types";

export interface EditorialSplitProps {
  image?: TemplateImage;
  eyebrow?: string;
  heading: string;
  body: string;
  cta?: TemplateLink;
  mediaSide: "left" | "right";
}

export function EditorialSplit({ image, eyebrow, heading, body, cta, mediaSide }: EditorialSplitProps) {
  return (
    // Mobile stacks the columns with media first regardless of mediaSide
    // (media renders first in DOM order); mediaSide only flips ≥768.
    <section className={`flex flex-col gap-brand p-brand md:flex-row ${mediaSide === "right" ? "md:flex-row-reverse" : ""}`}>
      <div className="relative aspect-[4/3] flex-1 overflow-hidden rounded-brand bg-neutral-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-brand">
        {eyebrow ? <p className="text-sm font-semibold uppercase tracking-wide">{eyebrow}</p> : null}
        <h2 className="font-brand text-3xl font-semibold">{heading}</h2>
        <p className="text-neutral-600">{body}</p>
        {cta ? (
          <a href={cta.href} className="w-fit rounded-brand border border-neutral-900 px-6 py-3 font-semibold">
            {cta.label}
          </a>
        ) : null}
      </div>
    </section>
  );
}
