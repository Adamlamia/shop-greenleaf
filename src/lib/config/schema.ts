// CORE — do not edit in forks.
// Zod schema for store.config.ts — the single source of customization
// (blueprint §4.2). Each namespace is an independent sub-schema composed
// into one, so sections stay maintainable and are validated independently
// (blueprint §9: avoid a config god-object).
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* identity — who the shop is                                          */
/* ------------------------------------------------------------------ */
export const identitySchema = z.object({
  name: z.string().min(1, '"identity.name" is required'),
  description: z.string().min(1, '"identity.description" is required'),
  locale: z.string().min(2, '"identity.locale" is required (e.g. "en-MY")'),
  currency: z
    .string({ required_error: '"identity.currency" is required' })
    .length(3, '"identity.currency" must be a 3-letter ISO code (e.g. "MYR")'),
});

/* ------------------------------------------------------------------ */
/* theme — design tokens → CSS variables → Tailwind                    */
/* ------------------------------------------------------------------ */
const hexColor = (field: string) =>
  z
    .string()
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
  spacing: z.string().min(1, '"theme.spacing" is required (e.g. "1.5rem")'),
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
    // Widget id is referenced from env at runtime; config only carries the flag
    // and a non-secret identifier if the fork prefers it inline.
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
    .string()
    .regex(/^[a-z0-9-]+$/, '"showcase.catalogRouteLabel" must be a URL slug (e.g. "products")'),
  /** How many featured products the landing page shows. */
  featuredCount: z
    .number({ required_error: '"showcase.featuredCount" is required' })
    .int('"showcase.featuredCount" must be a whole number')
    .positive('"showcase.featuredCount" must be at least 1')
    .max(12, '"showcase.featuredCount" must be 12 or fewer'),
  /** Landing content file, relative to /content (e.g. "landing.json"). */
  landingContentFile: z
    .string()
    .min(1, '"showcase.landingContentFile" is required (e.g. "landing.json")'),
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
});

export type StoreConfig = z.infer<typeof storeConfigSchema>;
export type PaymentConfig = z.infer<typeof paymentSchema>;
export type ThemeConfig = z.infer<typeof themeSchema>;
