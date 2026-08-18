// CORE — do not edit in forks.
// Generic carousel shell (spec §10: one CardSlider serves home ×4, PDP ×3,
// content ×2, PLP ×1). Static scaffold: renders the heading row, the slide
// track as a horizontally scrollable row, and the arrows / progress-bar /
// counter chrome observed on Polywood. No scroll logic yet.
import type { ReactNode } from "react";

export interface CardSliderProps {
  /** Section heading rendered above the track; omit for chrome-less use. */
  heading?: string;
  /** Optional link rendered opposite the heading (e.g. "View all"). */
  headingLink?: { label: string; href: string };
  /** Slide elements — each child becomes one slide in the track. */
  children: ReactNode;
  /** Total slide count for the "n / m" counter chrome. */
  slideCount: number;
}

export function CardSlider({ heading, headingLink, children, slideCount }: CardSliderProps) {
  return (
    <section className="w-full">
      {heading ? (
        <div className="mb-brand flex items-baseline justify-between gap-brand">
          <h2 className="font-brand text-2xl font-semibold">{heading}</h2>
          {headingLink ? (
            <a href={headingLink.href} className="text-sm text-primary underline">
              {headingLink.label}
            </a>
          ) : null}
        </div>
      ) : null}

      {/* TODO(M4-R3): scroll-snap behavior, arrow paging, drag support, and
          live progress/counter state (client component boundary goes here). */}
      <div className="flex gap-brand overflow-x-auto">{children}</div>

      {/* Carousel chrome — arrows + progress bar + "n / m" counter (spec §10).
          Static placeholders; wired in R3. */}
      <div className="mt-brand flex items-center gap-brand">
        <button type="button" aria-label="Previous slide" className="rounded-brand border border-neutral-300 px-3 py-1">
          ‹
        </button>
        <button type="button" aria-label="Next slide" className="rounded-brand border border-neutral-300 px-3 py-1">
          ›
        </button>
        <div className="h-0.5 flex-1 bg-neutral-200">
          {/* TODO(M4-R3): progress fill width tracks scroll position. */}
          <div className="h-full w-0 bg-primary" />
        </div>
        <span className="text-sm text-neutral-500">1 / {slideCount}</span>
      </div>
    </section>
  );
}
