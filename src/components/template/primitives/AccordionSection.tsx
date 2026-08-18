// CORE — do not edit in forks.
// Generic accordion row (spec §10: one AccordionSection serves the footer
// groups, PDP sections, value-prop accordions, and FAQs). Scaffolded on
// native <details>/<summary> so the static skeleton is usable without JS;
// R3 may promote it to a controlled client component for animation.
import type { ReactNode } from "react";

export interface AccordionSectionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function AccordionSection({ title, children, defaultOpen }: AccordionSectionProps) {
  return (
    <details open={defaultOpen} className="border-b border-neutral-200">
      {/* TODO(M4-R3): replace the native marker with the +/− toggle icon and
          add open/close animation (controlled state, reduced-motion aware). */}
      <summary className="cursor-pointer list-none py-brand font-semibold">{title}</summary>
      <div className="pb-brand text-sm text-neutral-600">{children}</div>
    </details>
  );
}
