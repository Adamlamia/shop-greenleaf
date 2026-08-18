// CORE — do not edit in forks.
// PDP media gallery (spec §5.1 section 2; FIXED-TEMPLATE — media[] from the
// product record). Desktop ≥1024: vertical thumb rail + 1:1 stage with
// stage switching and zoom-on-click. Mobile <1024: swipe stage (CSS
// scroll-snap) with an "n of m" progress line. Video slides are omitted —
// the media model is images-only.
"use client";

import { useRef, useState } from "react";

import type { TemplateImage } from "../types";

export interface ProductGalleryProps {
  media: TemplateImage[];
}

export function ProductGallery({ media }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [mobileIndex, setMobileIndex] = useState(0);
  const trackRef = useRef<HTMLUListElement | null>(null);

  const stage = media[activeIndex] ?? media[0];

  // Derive the mobile "n of m" counter from the swipe scroll position.
  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setMobileIndex(Math.min(media.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  };

  if (media.length === 0) {
    return <div className="aspect-square rounded-brand bg-neutral-100" aria-hidden />;
  }

  return (
    <div>
      {/* Desktop: thumb rail + stage. */}
      <div className="hidden gap-brand lg:flex">
        <ul className="flex w-16 flex-col gap-2">
          {media.map((item, index) => (
            <li key={item.src}>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(index);
                  setZoomed(false);
                }}
                aria-label={`Show image ${index + 1}: ${item.alt}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`block aspect-square w-full overflow-hidden rounded-brand border ${
                  index === activeIndex ? "border-primary ring-1 ring-primary" : "border-neutral-200"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt="" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>

        <div className="relative aspect-square flex-1 overflow-hidden rounded-brand bg-neutral-100">
          {stage ? (
            <button
              type="button"
              onClick={() => setZoomed((value) => !value)}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              className={`h-full w-full ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={stage.src}
                alt={stage.alt}
                className={`h-full w-full object-cover transition-transform duration-300 motion-reduce:transition-none ${
                  zoomed ? "scale-150" : ""
                }`}
              />
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile: swipe stage + "n of m" progress line. */}
      <div className="lg:hidden">
        <ul
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-brand"
          aria-label="Product images"
        >
          {media.map((item) => (
            <li key={item.src} className="aspect-square w-full shrink-0 snap-center bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.src} alt={item.alt} className="h-full w-full object-cover" />
            </li>
          ))}
        </ul>
        {media.length > 1 ? (
          <p aria-live="polite" className="mt-2 text-center text-xs text-neutral-500">
            {mobileIndex + 1} of {media.length}
          </p>
        ) : null}
      </div>
    </div>
  );
}
