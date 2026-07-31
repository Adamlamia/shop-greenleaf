// CORE — do not edit in forks.
// Hero banner (spec §2.1 section 1; CONFIG-SLOT — image/headline/CTA from
// content/landing.json). Full-bleed image with overlaid copy block.
// Art-directed crops via responsive aspect classes: ~3:4 portrait on
// mobile, ~21:9 letterbox on desktop (spec §2.2).
import Image from "next/image";

import type { TemplateImage, TemplateLink } from "../types";

export interface HeroBannerProps {
  image?: TemplateImage;
  /** Small eyebrow/badge line above the headline (optional). */
  eyebrow?: string;
  title: string;
  subtitle?: string;
  cta?: TemplateLink;
  /** Secondary CTA (Polywood shows paired CTAs on some heroes). */
  secondaryCta?: TemplateLink;
}

export function HeroBanner({ image, eyebrow, title, subtitle, cta, secondaryCta }: HeroBannerProps) {
  return (
    <section className="relative overflow-hidden bg-neutral-100">
      {image ? (
        <Image src={image.src} alt={image.alt} fill unoptimized className="object-cover" />
      ) : null}
      <div className="relative flex aspect-[3/4] flex-col items-start justify-center gap-brand p-brand sm:aspect-[16/9] lg:aspect-[21/9] lg:max-h-[36rem] lg:w-full">
        {eyebrow ? <p className="text-sm font-semibold uppercase tracking-wide">{eyebrow}</p> : null}
        <h1 className="font-brand text-4xl font-bold">{title}</h1>
        {subtitle ? <p className="max-w-prose text-lg">{subtitle}</p> : null}
        <div className="flex gap-brand">
          {cta ? (
            <a href={cta.href} className="rounded-brand bg-primary px-6 py-3 font-semibold text-primary-foreground">
              {cta.label}
            </a>
          ) : null}
          {secondaryCta ? (
            <a href={secondaryCta.href} className="rounded-brand border border-neutral-900 px-6 py-3 font-semibold">
              {secondaryCta.label}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
