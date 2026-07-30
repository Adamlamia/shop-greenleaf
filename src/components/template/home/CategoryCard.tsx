// CORE — do not edit in forks.
// Category card (spec §8 row 10; FIXED-TEMPLATE — cards generate from
// catalog categories, imagery per fork). Slide unit for the CardSlider.
import type { TemplateImage } from "../types";

export interface CategoryCardProps {
  image?: TemplateImage;
  label: string;
  href: string;
}

export function CategoryCard({ image, label, href }: CategoryCardProps) {
  return (
    <a href={href} className="block w-56 shrink-0">
      <div className="relative aspect-square overflow-hidden rounded-brand bg-neutral-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
        ) : null}
      </div>
      <p className="mt-2 text-center font-semibold">{label}</p>
    </a>
  );
}
