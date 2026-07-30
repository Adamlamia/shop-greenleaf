// CORE — do not edit in forks.
// Swatch group slot (adjudication row 12: single-SKU stands — no variant
// system, no schema changes). The slot renders NOTHING without options, so
// every current product simply shows no swatches; the markup below only
// activates if a future variant model supplies data.
import type { TemplateSwatchOption } from "../types";

export interface SwatchGroupProps {
  label?: string;
  options: TemplateSwatchOption[];
}

export function SwatchGroup({ label, options }: SwatchGroupProps) {
  if (options.length === 0) return null;

  return (
    <fieldset>
      {label ? <legend className="mb-2 text-sm font-semibold">{label}</legend> : null}
      {/* TODO(M4-R3): selection state + per-variant price update — blocked
          on a variant/option model (post-v1 decision); static chips only. */}
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.name}>
            <button
              type="button"
              title={option.priceLabel ? `${option.name} — ${option.priceLabel}` : option.name}
              className="h-8 w-8 rounded-full border border-neutral-300"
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
