# Design System Token Expansion — Gap Analysis (R1)

> Round 1 analysis for the storeforge theming deepening initiative.
> Blueprint §9 risk: "Theming too shallow for real brand differences."

---

## Current State

### CSS Variables Emitted: 5

| Variable | Source | Controls |
|:---|:---|:---|
| `--color-primary` | `theme.primary` | Brand primary color (buttons, links, headings, accents) |
| `--color-primary-foreground` | `theme.primaryForeground` | Text/icon color rendered on primary surfaces |
| `--radius-brand` | `theme.radius` | Border radius for cards, buttons, inputs |
| `--font-brand` | `theme.font` → `fonts.ts` registry | Body/heading font family (next/font pipeline) |
| `--spacing-brand` | `theme.spacing` | Base spacing rhythm unit (p-brand, gap-brand, etc.) |

### Pipeline Flow

```
store.config.ts (theme: { primary, primaryForeground, radius, font, spacing })
    ↓ Zod validation (schema.ts: themeSchema)
    ↓
theme.ts: themeToCssVariables() → 5 CSS variable key-value pairs
fonts.ts: resolveBrandFont() → --font-brand class or inline fallback
    ↓
layout.tsx: merges themeStyle() + brandFont.styleVars → inline style on <html>
    ↓
globals.css: documents the contract; body uses var(--font-brand)
tailwind.config.ts: maps variables → Tailwind utilities
    ↓
Components: use `bg-primary`, `text-primary-foreground`, `rounded-brand`,
            `font-brand`, `p-brand`, `gap-brand`
```

### Tailwind Token Mapping

| Tailwind utility | CSS variable | Example usage |
|:---|:---|:---|
| `bg-primary` | `var(--color-primary)` | Hero section, CTA buttons |
| `text-primary` | `var(--color-primary)` | Headings, prices, links |
| `text-primary-foreground` | `var(--color-primary-foreground)` | Text on primary backgrounds |
| `bg-primary-foreground` | `var(--color-primary-foreground)` | Inverse buttons (hero CTA) |
| `rounded-brand` | `var(--radius-brand)` | Cards, buttons, inputs |
| `font-brand` | `var(--font-brand)` | Body text (via globals.css body rule) |
| `p-brand`, `gap-brand`, `py-brand` | `var(--spacing-brand)` | Layout rhythm |

---

## Component Color Audit

### Summary

- **Total non-token color findings: 15**
- **Hardcoded hex values in components: 0** ✅
- **Inline `style={{ color/background }}` with raw values: 0** ✅
- **Tailwind neutral palette classes bypassing tokens: 15** ⚠️

All findings use the `neutral-*` Tailwind palette for borders, backgrounds, and secondary text. These are NOT brand-differentiating — every fork looks identical in these areas. This is the core of the §9 risk.

### Findings Table

| # | File | Line | Class/Value | Semantic Role | Severity |
|:--|:---|:---|:---|:---|:---|
| 1 | `src/components/ProductCard.tsx` | 18 | `border-neutral-200` | Card border | MEDIUM |
| 2 | `src/components/ProductCard.tsx` | 20 | `bg-neutral-100` | Image placeholder bg | MEDIUM |
| 3 | `src/components/ProductCard.tsx` | 35 | `text-neutral-500` | Category label text | MEDIUM |
| 4 | `src/components/CatalogView.tsx` | 23 | `border-neutral-300` | Inactive filter border | MEDIUM |
| 5 | `src/components/CatalogView.tsx` | 45 | `border-neutral-300` | Empty state border | MEDIUM |
| 6 | `src/components/CatalogView.tsx` | 45 | `text-neutral-500` | Empty state text | MEDIUM |
| 7 | `src/components/CatalogUnavailable.tsx` | 6 | `border-neutral-300` | Error state border | MEDIUM |
| 8 | `src/components/CatalogUnavailable.tsx` | 6 | `text-neutral-500` | Error state text | MEDIUM |
| 9 | `src/app/page.tsx` | 59 | `border-neutral-200` | Section border | MEDIUM |
| 10 | `src/app/page.tsx` | 61 | `text-neutral-600` | Section body text | MEDIUM |
| 11 | `src/app/page.tsx` | 71 | `text-neutral-500` | "Nothing featured" text | MEDIUM |
| 12 | `src/app/[catalog]/[slug]/page.tsx` | 88 | `bg-neutral-100` | Gallery placeholder bg | MEDIUM |
| 13 | `src/app/[catalog]/[slug]/page.tsx` | 101 | `bg-neutral-100` | Thumbnail placeholder bg | MEDIUM |
| 14 | `src/app/[catalog]/[slug]/page.tsx` | 116 | `text-neutral-500` | Category label text | MEDIUM |
| 15 | `src/app/[catalog]/[slug]/page.tsx` | 120 | `text-neutral-600` | Description body text | MEDIUM |
| 16 | `src/app/error.tsx` | 11 | `text-neutral-500` | Error helper text | LOW |
| 17 | `src/app/not-found.tsx` | 9 | `text-neutral-500` | 404 helper text | LOW |

**Total: 17 findings across 7 files** (corrected from initial count of 15 after including error.tsx and not-found.tsx).

### Unique Neutral Classes Used

| Tailwind class | Occurrences | Semantic role |
|:---|:---|:---|
| `text-neutral-500` | 7 | Muted/secondary text |
| `border-neutral-300` | 4 | Default borders |
| `border-neutral-200` | 2 | Lighter borders (cards, sections) |
| `bg-neutral-100` | 3 | Subtle backgrounds (image placeholders) |
| `text-neutral-600` | 2 | Body text (slightly darker than muted) |

---

## Missing Semantic Tokens

### Recommended New CSS Variables

Based on the UI/UX Pro Max design system output and the component audit, these tokens should be added to the pipeline:

| Token | Derivation Strategy | Replaces | Components Affected |
|:---|:---|:---|:---|
| `--color-muted` | Config or derived from primary | `text-neutral-500` | ProductCard, CatalogView, CatalogUnavailable, page.tsx, detail page, error, not-found |
| `--color-border` | Config or derived from primary | `border-neutral-200`, `border-neutral-300` | ProductCard, CatalogView, CatalogUnavailable, page.tsx |
| `--color-surface` | Config or derived from primary | `bg-neutral-100` | ProductCard (image placeholder), detail page (gallery) |
| `--color-foreground` | Config or derived | `text-neutral-600` | page.tsx (section body), detail page (description) |
| `--color-secondary` | Config field | New token (no current usage) | Future: secondary buttons, badges |
| `--color-accent` | Config field | New token (no current usage) | Future: CTA highlights, sale badges |
| `--color-background` | Config field | `body` background (currently white) | Root layout, globals.css |
| `--color-destructive` | Config field | New token (no current usage) | Future: error states, form validation |
| `--color-ring` | Derived from primary | New token (no current usage) | Future: focus rings, input focus states |

### Recommended Typography Tokens

| Token | Derivation Strategy | Purpose |
|:---|:---|:---|
| `--font-heading` | Config field (optional, fallback to --font-brand) | Heading font differentiation |
| `--text-xs` – `--text-3xl` | Fixed scale or config | Consistent type scale (currently using Tailwind defaults) |

### Recommended Spacing Tokens

| Token | Derivation Strategy | Purpose |
|:---|:---|:---|
| `--space-xs` – `--space-3xl` | Scale derived from `--spacing-brand` | Fine-grained spacing control (currently only `brand` unit) |

### Recommended Shadow Tokens

| Token | Derivation Strategy | Purpose |
|:---|:---|:---|
| `--shadow-sm` | Fixed or config | Subtle lift (hover states) |
| `--shadow-md` | Fixed or config | Cards, buttons |
| `--shadow-lg` | Fixed or config | Modals, dropdowns |
| `--shadow-xl` | Fixed or config | Hero images, featured cards |

---

## UI/UX Pro Max Skill Recommendations

### Style Recommended

**Trust & Authority** — Professional, clean, modern with emphasis on credibility signals.

- **Keywords:** Certificates/badges displayed, expert credentials, case studies with metrics, before/after comparisons, industry recognition, security badges
- **Best For:** Healthcare/medical, financial services, enterprise software, premium/luxury products, legal services
- **Performance:** Excellent | **Accessibility:** WCAG AAA
- **Mode Support:** Light ✓ Full, Dark ✓ Full

### Color Palette Recommended

| Role | Hex | CSS Variable |
|:---|:---|:---|
| Primary | `#1E40AF` | `--color-primary` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Secondary | `#3B82F6` | `--color-secondary` |
| Accent/CTA | `#EA580C` | `--color-accent` |
| Background | `#EFF6FF` | `--color-background` |
| Foreground | `#1E3A8A` | `--color-foreground` |
| Muted | `#E9EEF6` | `--color-muted` |
| Border | `#BFDBFE` | `--color-border` |
| Destructive | `#DC2626` | `--color-destructive` |
| Ring | `#1E40AF` | `--color-ring` |

**Notes:** Professional blue + urgent orange. Accent adjusted from `#F97316` for WCAG 3:1 contrast.

> **NOTE:** The current Aurora Services config uses `#7c3aed` (violet) as primary. The skill recommends `#1E40AF` (blue). This is a **recommendation**, not a mandate — the config owner decides. The pipeline should support either.

### Typography Recommended

- **Heading Font:** EB Garamond (serif — authoritative, traditional)
- **Body Font:** Lato (sans-serif — clean, readable)
- **Mood:** Legal, professional, traditional, trustworthy, formal, authoritative

> **NOTE:** Neither EB Garamond nor Lato are currently in the `fonts.ts` registry (which ships Inter, Montserrat, Poppins). Adding them is a core change (font files ship with the template).

### Spacing Variables

| Token | Value | Usage |
|:---|:---|:---|
| `--space-xs` | `0.25rem` | Tight gaps |
| `--space-sm` | `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `1rem` | Standard padding |
| `--space-lg` | `1.5rem` | Section padding |
| `--space-xl` | `2rem` | Large gaps |
| `--space-2xl` | `3rem` | Section margins |
| `--space-3xl` | `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|:---|:---|:---|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

### Key Effects

- Badge hover effects
- Metric pulse animations
- Certificate carousel
- Smooth stat reveal

### Anti-Patterns to Avoid

- ❌ Outdated design
- ❌ Hidden credentials
- ❌ AI purple/pink gradients
- ❌ Emojis as icons (use SVG: Heroicons/Lucide)
- ❌ Missing `cursor-pointer` on clickable elements
- ❌ Layout-shifting hovers (scale transforms that shift layout)
- ❌ Low contrast text (maintain 4.5:1 minimum)
- ❌ Instant state changes (always use transitions 150-300ms)
- ❌ Invisible focus states (must be visible for a11y)

### Pre-Delivery Checklist (Theming-Relevant Items)

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

---

## Gap Summary

### Tokens to Add

| Category | Tokens | Derivation Strategy |
|:---|:---|:---|
| **Color (semantic neutrals)** | `muted`, `border`, `surface`, `foreground` | Auto-derived from `primary` in `themeToCssVariables()` (e.g., mix primary hue with white/gray) OR explicit config fields |
| **Color (new roles)** | `secondary`, `accent`, `background`, `destructive`, `ring` | New optional config fields with sensible defaults derived from `primary` |
| **Typography** | `font-heading` (optional) | New config field, falls back to `font` |
| **Spacing scale** | `space-xs` through `space-3xl` | Derived from `spacing` (multiplicative scale: 0.25×, 0.5×, 1×, 1.5×, 2×, 3×, 4×) |
| **Shadows** | `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl` | Fixed values OR tinted with primary hue |

### Components That Need Updating

| Component | Changes Needed |
|:---|:---|
| `src/components/ProductCard.tsx` | Replace `border-neutral-200` → `border-border`, `bg-neutral-100` → `bg-surface`, `text-neutral-500` → `text-muted` |
| `src/components/CatalogView.tsx` | Replace `border-neutral-300` → `border-border`, `text-neutral-500` → `text-muted` |
| `src/components/CatalogUnavailable.tsx` | Replace `border-neutral-300` → `border-border`, `text-neutral-500` → `text-muted` |
| `src/app/page.tsx` | Replace `border-neutral-200` → `border-border`, `text-neutral-600` → `text-foreground`, `text-neutral-500` → `text-muted` |
| `src/app/[catalog]/[slug]/page.tsx` | Replace `bg-neutral-100` → `bg-surface`, `text-neutral-500` → `text-muted`, `text-neutral-600` → `text-foreground` |
| `src/app/error.tsx` | Replace `text-neutral-500` → `text-muted` |
| `src/app/not-found.tsx` | Replace `text-neutral-500` → `text-muted` |
| `tailwind.config.ts` | Add new color entries mapping to new CSS variables |
| `src/lib/config/schema.ts` | Add optional fields for new tokens |
| `src/lib/config/theme.ts` | Emit new CSS variables (derived or passthrough) |
| `src/styles/globals.css` | Document new variable contract |

### Risks and Mitigation

| Risk | Impact | Mitigation |
|:---|:---|:---|
| **Breaking existing forks** | Forks with customized `store.config.ts` may lack new fields | All new config fields MUST be optional with defaults derived from existing `primary` |
| **Over-engineering** | Too many tokens overwhelm fork customizers | Start with semantic neutrals (`muted`, `border`, `surface`, `foreground`) — highest impact, lowest config burden |
| **Auto-derivation quality** | Programmatic color derivation may produce ugly results | Use OKLCH color space for derivation; provide manual override via config |
| **Font registry expansion** | Adding fonts is a core change (font files ship with template) | Defer to a separate milestone; current registry (Inter, Montserrat, Poppins) is sufficient for v1 |
| **Tailwind config bloat** | Mapping every token to a Tailwind utility increases config complexity | Only map tokens that are actually consumed by components |

### Recommended Phasing

1. **Phase 1 (R2):** Add semantic neutrals (`muted`, `border`, `surface`, `foreground`) as auto-derived CSS variables. Update all components to use them. Zero config changes required for forks.
2. **Phase 2 (R3):** Add optional config fields for `secondary`, `accent`, `background`, `destructive`. Add shadow tokens. Expand Tailwind mapping.
3. **Phase 3 (R4):** Add spacing scale derivation, optional `font-heading`, and dark mode support.

---

## Appendix: Files Read During Analysis

- `src/lib/config/schema.ts` — themeSchema (Zod validation)
- `src/lib/config/theme.ts` — themeToCssVariables() function
- `src/lib/config/fonts.ts` — font pipeline (next/font registry)
- `tailwind.config.ts` — Tailwind CSS variable mapping
- `src/styles/globals.css` — base stylesheet and variable contract
- `store.config.ts` — Aurora Services sample config
- `src/components/ProductCard.tsx`
- `src/components/CatalogView.tsx`
- `src/components/CatalogUnavailable.tsx`
- `src/app/page.tsx`
- `src/app/layout.tsx`
- `src/app/error.tsx`
- `src/app/not-found.tsx`
- `src/app/[catalog]/page.tsx`
- `src/app/[catalog]/[slug]/page.tsx`
- `design-system/aurora-services/MASTER.md` — UI/UX Pro Max output
