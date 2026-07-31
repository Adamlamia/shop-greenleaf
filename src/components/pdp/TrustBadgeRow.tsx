// CORE — do not edit in forks.
// Trust badge row (spec §8 row 31; CONFIG-SLOT — icon + label list per
// fork). Renders nothing without badges.
import type { TemplateTrustBadge } from "../types";

export interface TrustBadgeRowProps {
  badges: TemplateTrustBadge[];
}

export function TrustBadgeRow({ badges }: TrustBadgeRowProps) {
  if (badges.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-brand">
      {badges.map((badge) => (
        <li key={badge.label} className="flex items-center gap-2 text-sm text-neutral-600">
          {badge.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={badge.icon.src} alt={badge.icon.alt} className="h-5 w-5" />
          ) : null}
          {badge.label}
        </li>
      ))}
    </ul>
  );
}
