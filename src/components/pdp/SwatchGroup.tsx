// CORE — do not edit in forks.
// Swatch group slot (adjudication row 12: single-SKU stands — no variant
// system, no schema changes). The slot renders NOTHING without options, so
// every current product simply shows no swatches; the markup below only
// activates if a future variant model supplies data. Selection is local
// visual state only — per-variant price updates stay post-v1 with the
// variant/option model.
"use client";

import { useState } from "react";

import type { TemplateSwatchOption } from "../types";

export interface SwatchGroupProps {
  label?: string;
  options: TemplateSwatchOption[];
}

export function SwatchGroup({ label, options }: SwatchGroupProps) {
  const [selected, setSelected] = useState<string | undefined>(options[0]?.name);

  if (options.length === 0) return null;

  const selectedOption = options.find((option) => option.name === selected);

  return (
    <fieldset>
      {label ? (
        <legend className="mb-2 text-sm font-semibold">
          {label}
          {selectedOption ? <span className="ml-1 font-normal text-neutral-500">— {selectedOption.name}</span> : null}
        </legend>
      ) : null}
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.name}>
            <button
              type="button"
              onClick={() => setSelected(option.name)}
              aria-pressed={option.name === selected}
              title={option.priceLabel ? `${option.name} — ${option.priceLabel}` : option.name}
              className={`h-8 w-8 rounded-full border ${
                option.name === selected ? "border-primary ring-2 ring-primary" : "border-neutral-300"
              }`}
              style={option.colorHex ? { backgroundColor: option.colorHex } : undefined}
            >
              <span className="sr-only">{option.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
