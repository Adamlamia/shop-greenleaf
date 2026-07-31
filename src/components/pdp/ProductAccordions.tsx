// CORE — do not edit in forks.
// PDP information accordions (spec §5.1 section 4; FIXED-TEMPLATE — section
// content from product fields: details, dimensions, materials, care…).
// Reviews & Questions is omitted (adjudication row 15 — testimonials on the
// homepage replace it).
import type { TemplateAccordionItem } from "../types";

import { AccordionSection } from "../primitives";

export interface ProductAccordionsProps {
  sections: TemplateAccordionItem[];
}

export function ProductAccordions({ sections }: ProductAccordionsProps) {
  if (sections.length === 0) return null;

  return (
    <div className="border-t border-neutral-200">
      {sections.map((section) => (
        <AccordionSection key={section.title} title={section.title} defaultOpen={section.defaultOpen}>
          <p>{section.body}</p>
        </AccordionSection>
      ))}
      {/* TODO(post-v1): add-ons cross-sell accordion (spec §5.1; adjudication
          row 13) — needs a product-relation model. */}
    </div>
  );
}
