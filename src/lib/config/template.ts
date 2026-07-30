// CORE — do not edit in forks.
// M4 template config surface — extends the store schema with the layout
// slots introduced by the template skeleton (utility links, footer link
// taxonomy — POLYWOOD_SKELETON.md §1/§7 + scope adjudication). Lives in
// its own module so the M2/M3 namespaces in schema.ts stay untouched.
//
// Every field is optional with a safe default: existing fork configs
// validate unchanged, and absent slots simply collapse in the UI
// (AnnouncementBar utility half, footer groups, phone, legal text).
import { z } from "zod";

import { storeConfigSchema } from "./schema";

/** Label + href pair reused by every link slot. */
export const templateLinkSchema = z.object({
  label: z.string().min(1, '"label" is required on template links'),
  href: z.string().min(1, '"href" is required on template links'),
});

/* ------------------------------------------------------------------ */
/* header — utility bar links (adjudication row 1: CONFIG-SLOT)        */
/* ------------------------------------------------------------------ */
export const templateHeaderSchema = z.object({
  /** Right side of the announcement bar; empty → the row half is hidden. */
  utilityLinks: z.array(templateLinkSchema).default([]),
});

/* ------------------------------------------------------------------ */
/* footer — link taxonomy per spec §7.3 (groups/social/legal/phone)    */
/* ------------------------------------------------------------------ */
export const templateFooterSchema = z.object({
  /** Link columns (desktop) / accordion rows (mobile) — fork-defined. */
  groups: z
    .array(
      z.object({
        title: z.string().min(1, '"template.footer.groups[].title" is required'),
        links: z.array(templateLinkSchema).default([]),
      }),
    )
    .default([]),
  social: z
    .array(
      z.object({
        network: z.string().min(1, '"template.footer.social[].network" is required'),
        href: z.string().min(1, '"template.footer.social[].href" is required'),
      }),
    )
    .default([]),
  legalLinks: z.array(templateLinkSchema).default([]),
  /** Optional support phone for the legal bar (spec §7.4). */
  phone: z.string().optional(),
  /** Copyright / disclaimer line. */
  legalText: z.string().optional(),
});

/* ------------------------------------------------------------------ */
/* composed template namespace + extended store schema                 */
/* ------------------------------------------------------------------ */
export const templateConfigSchema = z.object({
  header: templateHeaderSchema.default({}),
  footer: templateFooterSchema.default({}),
});

/** Store schema + optional `template` namespace. The default cascade means
 *  a config with no `template` key resolves to fully-populated empty slots. */
export const storeConfigWithTemplateSchema = storeConfigSchema.extend({
  template: templateConfigSchema.default({}),
});

/** Resolved config shape (defaults applied) — what the loader exports. */
export type ResolvedStoreConfig = z.infer<typeof storeConfigWithTemplateSchema>;
/** Authoring shape (defaults optional) — what defineStore() accepts. */
export type StoreConfigInput = z.input<typeof storeConfigWithTemplateSchema>;
export type TemplateConfig = z.infer<typeof templateConfigSchema>;
