// CORE — do not edit in forks.
// Testimonial carousel (adjudication row 7: CONFIG-SLOT — static
// testimonials from landing.json replace Polywood's review-backed
// carousel; no review system ships). Built on the CardSlider primitive.
import type { TemplateTestimonial } from "../types";

import { CardSlider } from "../primitives";

export interface TestimonialCarouselProps {
  heading?: string;
  testimonials: TemplateTestimonial[];
}

export function TestimonialCarousel({ heading, testimonials }: TestimonialCarouselProps) {
  if (testimonials.length === 0) return null;

  return (
    <section className="p-brand">
      <CardSlider heading={heading} slideCount={testimonials.length}>
        {testimonials.map((testimonial) => (
          <figure
            key={testimonial.name + testimonial.quote.slice(0, 16)}
            className="w-80 shrink-0 rounded-brand border border-neutral-200 p-brand"
          >
            {typeof testimonial.rating === "number" ? (
              <p aria-label={`${testimonial.rating} out of 5 stars`} className="text-sm text-primary">
                <span aria-hidden>
                  {"★".repeat(Math.round(testimonial.rating))}
                  {"☆".repeat(5 - Math.round(testimonial.rating))}
                </span>
              </p>
            ) : null}
            <blockquote className="mt-2 text-neutral-700">“{testimonial.quote}”</blockquote>
            <figcaption className="mt-2 text-sm font-semibold">
              {testimonial.name}
              {testimonial.productLabel ? (
                <span className="ml-1 font-normal text-neutral-500">— {testimonial.productLabel}</span>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </CardSlider>
    </section>
  );
}
