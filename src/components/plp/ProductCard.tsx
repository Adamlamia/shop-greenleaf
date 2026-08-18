// CORE — do not edit in forks.
// Product card (spec §3.4; FIXED-TEMPLATE) — image, category label, name,
// price line. Purely presentational: the routes map catalog rows into
// these props (pricing text pre-formatted via lib/format displayPrice).
import Image from "next/image";

import type { TemplateImage } from "../types";

export interface ProductCardProps {
  href: string;
  image?: TemplateImage;
  /** Small category/collection label above the name. */
  categoryLabel?: string;
  name: string;
  /** Pre-formatted price text (or "Price on request" for showcase items). */
  priceLabel: string;
}

export function ProductCard({ href, image, categoryLabel, name, priceLabel }: ProductCardProps) {
  return (
    <a href={href} className="group flex flex-col gap-2">
      <div className="relative aspect-square overflow-hidden rounded-brand bg-neutral-100">
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            fill
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : null}
      </div>
      {categoryLabel ? (
        <p className="text-xs uppercase tracking-wide text-neutral-500">{categoryLabel}</p>
      ) : null}
      <h3 className="font-semibold leading-snug group-hover:text-primary">{name}</h3>
      <p className="text-sm text-neutral-600">{priceLabel}</p>
    </a>
  );
}
