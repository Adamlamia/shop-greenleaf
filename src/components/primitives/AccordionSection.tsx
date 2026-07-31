"use client";
// CORE — do not edit in forks.
// Generic accordion row (spec §10: one AccordionSection serves the footer
// groups, PDP sections, value-prop accordions, and FAQs). Controlled
// disclosure with a +/− toggle icon and an animated open/close (grid-rows
// transition — disabled under prefers-reduced-motion via motion-reduce).
import { useId, useState, type ReactNode } from "react";

export interface AccordionSectionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function AccordionSection({ title, children, defaultOpen }: AccordionSectionProps) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const panelId = useId();

  return (
    <div className="border-b border-neutral-200">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between py-brand text-left font-semibold"
      >
        {title}
        <span aria-hidden className="ml-2 text-lg text-neutral-500">
          {open ? "−" : "+"}
        </span>
      </button>
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="pb-brand text-sm text-neutral-600">{children}</div>
        </div>
      </div>
    </div>
  );
}
