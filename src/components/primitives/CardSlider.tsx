"use client";
// CORE — do not edit in forks.
// Generic carousel shell (spec §10: one CardSlider serves home ×4, PDP ×3,
// content ×2, PLP ×1). Scroll-snap track with arrow paging, drag/swipe via
// native overflow scrolling, and live progress/counter chrome. Honors
// prefers-reduced-motion (instant jumps instead of smooth scrolling).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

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

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CardSlider({ heading, headingLink, children, slideCount }: CardSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  /** 0..1 scroll fraction driving the progress fill + counter. */
  const [fraction, setFraction] = useState(0);
  const [canScroll, setCanScroll] = useState(false);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const range = track.scrollWidth - track.clientWidth;
    setCanScroll(range > 1);
    setFraction(range > 1 ? Math.min(1, Math.max(0, track.scrollLeft / range)) : 0);
  }, []);

  useEffect(() => {
    measure();
    // Track/viewport resizes change the scroll range (responsive slides).
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure]);

  const page = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.9,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  const current = slideCount > 1 ? Math.round(fraction * (slideCount - 1)) + 1 : 1;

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

      <div
        ref={trackRef}
        onScroll={measure}
        className="flex snap-x snap-mandatory gap-brand overflow-x-auto [&>*]:snap-start"
      >
        {children}
      </div>

      {/* Carousel chrome — arrows + progress bar + "n / m" counter (spec §10);
          hidden when everything fits in the viewport. */}
      {canScroll && slideCount > 1 ? (
        <div className="mt-brand flex items-center gap-brand">
          <button
            type="button"
            aria-label="Previous slide"
            disabled={fraction <= 0}
            onClick={() => page(-1)}
            className="rounded-brand border border-neutral-300 px-3 py-1 disabled:opacity-40"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next slide"
            disabled={fraction >= 1}
            onClick={() => page(1)}
            className="rounded-brand border border-neutral-300 px-3 py-1 disabled:opacity-40"
          >
            ›
          </button>
          <div className="h-0.5 flex-1 bg-neutral-200">
            <div
              className="h-full bg-primary transition-[width] duration-150 motion-reduce:transition-none"
              style={{ width: `${Math.round(fraction * 100)}%` }}
            />
          </div>
          <span aria-live="polite" className="text-sm text-neutral-500">
            {current} / {slideCount}
          </span>
        </div>
      ) : null}
    </section>
  );
}
