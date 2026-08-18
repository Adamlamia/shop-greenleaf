// CORE — do not edit in forks.
// Step carousel (spec §8 row 35; CONFIG-SLOT via the content-page section
// stack) — numbered process steps on the CardSlider primitive.
import type { TemplateStep } from "../types";

import { CardSlider } from "../primitives";

export interface StepCarouselProps {
  heading?: string;
  steps: TemplateStep[];
}

export function StepCarousel({ heading, steps }: StepCarouselProps) {
  if (steps.length === 0) return null;

  return (
    <section className="p-brand">
      <CardSlider heading={heading} slideCount={steps.length}>
        {steps.map((step, index) => (
          <div key={step.label} className="w-72 shrink-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-brand bg-neutral-100">
              {step.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={step.image.src} alt={step.image.alt} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <p className="mt-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Step {index + 1}
            </p>
            <h3 className="font-semibold">{step.label}</h3>
            <p className="text-sm text-neutral-600">{step.body}</p>
          </div>
        ))}
      </CardSlider>
    </section>
  );
}
