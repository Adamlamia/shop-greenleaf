// CORE — do not edit in forks.
// Full-bleed banner (spec §8 row 17; CONFIG-SLOT via the landing section
// stack) — edge-to-edge image with centered headline + CTA.
import type { TemplateImage, TemplateLink } from "../types";

export interface FullBleedBannerProps {
  image?: TemplateImage;
  headline: string;
  cta?: TemplateLink;
}

export function FullBleedBanner({ image, headline, cta }: FullBleedBannerProps) {
  return (
    <section className="relative overflow-hidden bg-neutral-200">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.src} alt={image.alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
      <div className="relative flex min-h-64 flex-col items-center justify-center gap-brand p-brand text-center">
        <h2 className="font-brand text-3xl font-semibold">{headline}</h2>
        {cta ? (
          <a href={cta.href} className="rounded-brand bg-primary px-6 py-3 font-semibold text-primary-foreground">
            {cta.label}
          </a>
        ) : null}
      </div>
    </section>
  );
}
