// CORE — do not edit in forks.
// PDP media gallery (spec §5.1 section 2; FIXED-TEMPLATE — media[] from the
// product record). Desktop: vertical thumb rail + 1:1 stage; mobile: swipe
// stage with an "n of m" progress line. Static scaffold shows the first
// image on the stage and the full thumb rail.
import type { TemplateImage } from "../types";

export interface ProductGalleryProps {
  media: TemplateImage[];
}

export function ProductGallery({ media }: ProductGalleryProps) {
  const stage = media[0];

  return (
    <div className="flex gap-brand">
      {/* Thumb rail — TODO(M4-R3): desktop-only; mobile replaces it with
          swipe + "1 of N" progress (spec §5.2); active-thumb state. */}
      <ul className="flex w-16 flex-col gap-2">
        {media.map((item) => (
          <li key={item.src} className="aspect-square overflow-hidden rounded-brand border border-neutral-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt={item.alt} className="h-full w-full object-cover" />
          </li>
        ))}
      </ul>

      <div className="relative aspect-square flex-1 overflow-hidden rounded-brand bg-neutral-100">
        {stage ? (
          // TODO(M4-R3): stage switching, zoom-on-click, video slides.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={stage.src} alt={stage.alt} className="h-full w-full object-cover" />
        ) : null}
      </div>
    </div>
  );
}
