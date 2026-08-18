// CORE — do not edit in forks.
// Zod schema for store.config.ts — the single source of customization
// (blueprint §4.2). Each namespace is an independent sub-schema composed
// into one, so sections stay maintainable and are validated independently
// (blueprint §9: avoid a config god-object).
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* shared helpers                                                      */
/* ------------------------------------------------------------------ */
/** Zod 3 emits a generic "Required" for an ABSENT key, dropping the authored
 *  `.min(1, …)` message (M4-R4 defect (c)) — required_error restores it so a
 *  missing key and a present-but-empty string report the same readable line. */
const requiredString = (message: string) => z.string({ required_error: message }).min(1, message);

/** Config href/src values land directly in DOM attributes (M4-R5 security
 *  review): relative paths/fragments carry no scheme and always pass;
 *  absolute URLs must use an allow-listed scheme — anything else
 *  ("javascript:", "data:", …) is rejected at config-validation time. */
const SAFE_HREF_SCHEMES = new Set(["http", "https", "mailto", "tel"]);

export function isSafeHref(value: string): boolean {
  // Browsers strip ASCII control chars/whitespace when parsing URLs (so
  // "jav\tascript:…" would still execute) — normalize the same way first.
  const normalized = value.replace(/[\u0000-\u0020]/g, "");
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(normalized);
  return scheme === null || SAFE_HREF_SCHEMES.has(scheme[1].toLowerCase());
}

export const safeHrefMessage = (field: string) =>
  `"${field}" must be a relative path or an http(s)/mailto/tel URL — other URL schemes are not allowed`;

/* ------------------------------------------------------------------ */
/* identity — who the shop is                                          */
/* ------------------------------------------------------------------ */
export const identitySchema = z.object({
  name: requiredString('"identity.name" is required'),
  description: requiredString('"identity.description" is required'),
  locale: z
    .string({ required_error: '"identity.locale" is required (e.g. "en-MY")' })
    .min(2, '"identity.locale" is required (e.g. "en-MY")'),
  currency: z
    .string({ required_error: '"identity.currency" is required' })
    .length(3, '"identity.currency" must be a 3-letter ISO code (e.g. "MYR")'),
  /** Optional Open Graph image URL for link previews (M4 Integrations). */
  ogImage: z.string().optional(),
});

/* ------------------------------------------------------------------ */
/* theme — design tokens → CSS variables → Tailwind                    */
/* ------------------------------------------------------------------ */
const hexColor = (field: string) =>
  z
    .string({ required_error: `"${field}" must be a hex color (e.g. "#7c3aed")` })
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, `"${field}" must be a hex color (e.g. "#7c3aed")`);

export const themeSchema = z.object({
  primary: hexColor("theme.primary"),
  /** Contrast color rendered on top of primary surfaces (M2 token). */
  primaryForeground: hexColor("theme.primaryForeground"),
  // Optional semantic color tokens — auto-derived from primary when absent
  // (theme.ts: deriveTokenFromPrimary). Forks override for full palette control.
  secondary: hexColor("theme.secondary").optional(),
  accent: hexColor("theme.accent").optional(),
  background: hexColor("theme.background").optional(),
  foreground: hexColor("theme.foreground").optional(),
  muted: hexColor("theme.muted").optional(),
  border: hexColor("theme.border").optional(),
  destructive: hexColor("theme.destructive").optional(),
  ring: hexColor("theme.ring").optional(),
  radius: z.string().min(1, '"theme.radius" is required (e.g. "0.5rem")'),
  font: z.string().min(1, '"theme.font" is required (e.g. "Inter")'),
  /** Base brand spacing unit — drives section/grid rhythm (§9 coverage). */
  spacing: requiredString('"theme.spacing" is required (e.g. "1.5rem")'),
});

/* ------------------------------------------------------------------ */
/* payment — discriminated union on provider (blueprint §4.3)          */
/* Provider-specific fields are stubs; adapters own their final shape. */
/* Secrets (API keys) live in .env, never in store.config.ts.          */
/* ------------------------------------------------------------------ */
export const billplzPaymentSchema = z.object({
  provider: z.literal("billplz"),
  // Resolved (M3): Billplz non-secret surface. Both fields are optional at
  // the schema level so a fork can select the provider before its dashboard
  // values exist — absence hides the Pay Now UI and fails at first payment
  // use with a typed, actionable error, never at build time (G3-compatible;
  // the M2 schema tests pin `{ provider: "billplz" }` as valid).
  /** Billplz Collection ID (dashboard → Collections). Non-secret. */
  collectionId: z.string().min(1, '"payment.collectionId" is required for billplz').optional(),
  /** true → billplz-sandbox.com API, false → billplz.com. Explicit — no
   *  silent default; unset blocks payment use like a missing secret. */
  sandbox: z.boolean().optional(),
});

export const hitpayPaymentSchema = z.object({
  provider: z.literal("hitpay"),
  // TODO(post-v1): finalize HitPay-specific non-secret fields — deferred at
  // M3 because the first shop ships on Billplz (blueprint §8); the provider
  // stays config-selectable with a NotImplementedError adapter stub.
  paymentMethods: z.array(z.string()).optional(),
});

export const paymentSchema = z.discriminatedUnion("provider", [
  billplzPaymentSchema,
  hitpayPaymentSchema,
]);

/* ------------------------------------------------------------------ */
/* support — config-gated third-party embeds (blueprint §4.4)          */
/* ------------------------------------------------------------------ */
export const supportSchema = z.object({
  chatdaddy: z.object({
    enabled: z.boolean(),
    // Non-secret widget id from the ChatDaddy dashboard. Config is the only
    // source — layout.tsx reads it from here; no env fallback exists.
    // When enabled=true without widgetId, the widget silently skips rendering.
    widgetId: z.string().optional(),
  }),
});

/* ------------------------------------------------------------------ */
/* features — flags gating whole modules (blueprint §4.2)              */
/* ------------------------------------------------------------------ */
export const featuresSchema = z.object({
  cart: z.boolean(),
  reviews: z.boolean(),
  wishlist: z.boolean(),
  inquiryForm: z.boolean(),
  /** Explicit opt-in for the M3 "Pay Now" flow. Required like every other
   *  flag — no silent default; false keeps the pre-M3 posture (no payment UI
   *  renders). Promoted from optional in chain #7 as agreed in report #6 §5. */
  payNow: z.boolean(),
});

/* ------------------------------------------------------------------ */
/* showcase — presentation decisions for catalog & landing (M2)        */
/* Explicit fields, no .default(): every fork decision is deliberate.  */
/* ------------------------------------------------------------------ */
export const showcaseSchema = z.object({
  /** URL segment for the catalog listing (e.g. "products" or "services"). */
  catalogRouteLabel: z
    .string({ required_error: '"showcase.catalogRouteLabel" must be a URL slug (e.g. "products")' })
    .regex(/^[a-z0-9-]+$/, '"showcase.catalogRouteLabel" must be a URL slug (e.g. "products")'),
  /** How many featured products the landing page shows. */
  featuredCount: z
    .number({ required_error: '"showcase.featuredCount" is required' })
    .int('"showcase.featuredCount" must be a whole number')
    .positive('"showcase.featuredCount" must be at least 1')
    .max(12, '"showcase.featuredCount" must be 12 or fewer'),
  /** Landing content file, relative to /content (e.g. "landing.json"). */
  landingContentFile: requiredString(
    '"showcase.landingContentFile" is required (e.g. "landing.json")',
  ),
});

/* ------------------------------------------------------------------ */
/* template — layout slots for the baseline UI (M4)                    */
/* Utility links, header logo/announcement, footer link taxonomy —     */
/* POLYWOOD_SKELETON.md §1/§7 + scope adjudication. Every field is     */
/* optional with a safe default: existing fork configs validate        */
/* unchanged, and absent slots simply collapse in the UI.              */
/* ------------------------------------------------------------------ */

/** Label + href pair reused by every link slot. */
export const templateLinkSchema = z.object({
  label: requiredString('"label" is required on template links'),
  href: requiredString('"href" is required on template links').refine(
    isSafeHref,
    safeHrefMessage("href"),
  ),
});

export const templateHeaderSchema = z.object({
  /** Right side of the announcement bar; empty → the row half is hidden. */
  utilityLinks: z.array(templateLinkSchema).default([]),
  /** Announcement bar message; absent → the bar collapses. */
  announcement: z
    .object({
      message: requiredString('"template.header.announcement.message" is required'),
      href: z
        .string()
        .refine(isSafeHref, safeHrefMessage("template.header.announcement.href"))
        .optional(),
    })
    .optional(),
  /** Logo asset (content-route path); absent → text wordmark fallback. */
  logo: z
    .object({
      src: requiredString('"template.header.logo.src" is required').refine(
        isSafeHref,
        safeHrefMessage("template.header.logo.src"),
      ),
      alt: requiredString('"template.header.logo.alt" is required'),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
    })
    .optional(),
});

export const templateFooterSchema = z.object({
  /** Link columns (desktop) / accordion rows (mobile) — fork-defined. */
  groups: z
    .array(
      z.object({
        title: requiredString('"template.footer.groups[].title" is required'),
        links: z.array(templateLinkSchema).default([]),
      }),
    )
    .default([]),
  social: z
    .array(
      z.object({
        network: requiredString('"template.footer.social[].network" is required'),
        href: requiredString('"template.footer.social[].href" is required').refine(
          isSafeHref,
          safeHrefMessage("template.footer.social[].href"),
        ),
      }),
    )
    .default([]),
  legalLinks: z.array(templateLinkSchema).default([]),
  /** Optional support phone for the legal bar (spec §7.4). */
  phone: z.string().optional(),
  /** Copyright / disclaimer line. */
  legalText: z.string().optional(),
});

export const templateConfigSchema = z.object({
  header: templateHeaderSchema.default({}),
  footer: templateFooterSchema.default({}),
});

/* ------------------------------------------------------------------ */
/* analytics — config-gated tracking script injection (M4 Integrations) */
/* ------------------------------------------------------------------ */
export const analyticsSchema = z
  .object({
    provider: z.enum(["ga4"]).nullable().default(null),
    trackingId: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.provider === "ga4" && !value.trackingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["trackingId"],
        message: '"analytics.trackingId" is required when "analytics.provider" is "ga4"',
      });
    }
  });

/* ------------------------------------------------------------------ */
/* composed store schema                                               */
/* ------------------------------------------------------------------ */
export const storeConfigSchema = z.object({
  identity: identitySchema,
  theme: themeSchema,
  payment: paymentSchema,
  support: supportSchema,
  features: featuresSchema,
  showcase: showcaseSchema,
  analytics: analyticsSchema.default({ provider: null }),
});

/** Baseline schema (M4): store schema + optional `template` namespace.
 *  The default cascade means a config with no `template` key resolves to
 *  fully-populated empty slots. Kept separate from storeConfigSchema so
 *  the M2 no-silent-defaults contract on the core namespaces stays intact. */
export const storeConfigWithTemplateSchema = storeConfigSchema.extend({
  template: templateConfigSchema.default({}),
  analytics: analyticsSchema.default({ provider: null }),
});

export type StoreConfig = z.infer<typeof storeConfigSchema>;
export type PaymentConfig = z.infer<typeof paymentSchema>;
export type ThemeConfig = z.infer<typeof themeSchema>;
export type TemplateConfig = z.infer<typeof templateConfigSchema>;
export type AnalyticsConfig = z.infer<typeof analyticsSchema>;
/** Resolved config shape (defaults applied) — what the loader exports. */
export type ResolvedStoreConfig = z.infer<typeof storeConfigWithTemplateSchema>;
/** Authoring shape (defaults optional) — what defineStore() accepts. */
export type StoreConfigInput = z.input<typeof storeConfigWithTemplateSchema>;
