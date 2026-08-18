# Fork Playbook — launching a new store from this baseline

> Written at M4 close (branch `fix/m4-r5-review-close`). Every path, field, and
> command below is verified against the repo at that commit — if this document
> drifts from the code, that drift is a defect; fix the document.

storeforge is a **white-label template**: one codebase, many standalone shops.
A fork changes *data* (config, content, catalog, secrets) and never changes
*code*. The two zones are labeled in-file:

- `// CUSTOMIZATION SURFACE — this file is meant to be edited per fork.`
- `// CORE — do not edit in forks.`

---

## 1. Files a fork edits (the complete list)

| File / directory | What it controls | Validation |
|------------------|------------------|-----------|
| `store.config.ts` | Shop identity, theme tokens, payment provider, feature flags, showcase settings, header/footer chrome, ChatDaddy | Zod schema (`src/lib/config/schema.ts`) — invalid values fail loudly at startup with a readable message |
| `content/landing.json` | Landing-page copy (hero + marketing sections). File name is set by `showcase.landingContentFile` | Zod schema (`src/lib/content`) — malformed file fails at render with the file name in the error |
| `content/pages/*.json` | Generic content pages (the sample ships `about.json`, rendered at `/about`) | Same content pipeline, same fail-loudly rule |
| `content/images/` | All fork-owned images (`svg/png/jpg/jpeg/webp/avif`), served by the sanitized core route `/api/content-images/<name>`. Referenced by **bare file name** from `landing.json` and from `prisma/seed.ts` product `images` | Extension allow-list + path traversal guard in the route |
| `prisma/seed.ts` | The fork's catalog: categories and products/services (names, prices in the smallest currency unit, descriptions, image file names). Keep the `productSlugSchema` import — it rejects reserved/malformed slugs before anything touches the DB | Idempotent upserts keyed on slug; safe to re-run |
| `.env` (copied from `.env.example`) | All secrets: `DATABASE_URL`, `DATABASE_DIRECT_URL`, `APP_URL`, and the key block for your payment provider | Never committed; missing payment values fail at first payment use with a typed error, never at build time |

## 2. Files a fork never touches

Everything else — in particular:

- `src/**` — all application code, components, schemas, adapters (CORE).
- `prisma/schema.prisma` and `prisma/migrations/` — the shared data model.
- `next.config.ts`, `tailwind.config.ts`, `postcss.config.js`,
  `tsconfig.json`, `prisma.config.ts`, `vitest.config.ts`, `vitest.setup.ts`.
- `package.json` dependencies (upstream owns the dependency surface).

Theme changes go through `store.config.ts → theme` (tokens become CSS
variables), never through Tailwind config or component edits.

## 3. Launch sequence

```bash
# 1. Install
npm install

# 2. Secrets — copy the template and fill it in
#    (PowerShell: Copy-Item .env.example .env)
cp .env.example .env
#    Required now: DATABASE_URL (and APP_URL before testing payments).
#    Local Postgres quick-start via Docker is documented inside .env.example.

# 3. Database — applies migrations AND runs prisma/seed.ts automatically
npx prisma migrate dev

#    Re-seed alone later (idempotent):
npm run db:seed

# 4. Develop
npm run dev        # http://localhost:3000

# 5. Ship
npm run build      # must exit 0 — see §6 (works even with the DB unreachable)
npm run start
```

## 4. Payment gateway selection

The selection point is `store.config.ts → payment.provider`, a discriminated
union validated by the config schema:

- **`"billplz"`** — the shipped, working provider.
  - Non-secret config: `collectionId` (Billplz dashboard → Collections;
    until set, the Pay Now UI stays hidden) and `sandbox`
    (`true` → billplz-sandbox.com keys, `false` → billplz.com keys).
  - Secrets in `.env`: `BILLPLZ_API_KEY`, `BILLPLZ_X_SIGNATURE_KEY` —
    match them to the `sandbox` switch.
- **`"hitpay"`** — config-selectable but a deliberate stub (`TODO(post-v1)`,
  see `docs/reference/m4-deferred-ledger.md` §1b): its adapter throws
  `NotImplementedError` at first payment use. Do not launch a shop on it.

`APP_URL` (in `.env`) must be the public base URL of the deployment — the
gateway's webhook (`callback_url`) and customer return page (`redirect_url`)
are built from it.

## 5. ChatDaddy support widget

Configured **only** in `store.config.ts → support.chatdaddy` (no env
variable is consulted; the widget id is non-secret):

```ts
support: {
  chatdaddy: { enabled: true, widgetId: "your-widget-id" },
},
```

`enabled: true` **without** `widgetId` fails config validation loudly with a
readable error (M4-R5 defect fix) — the misconfiguration cannot ship silently.
Keep `{ enabled: false }` until you have a real id from the ChatDaddy
dashboard.

## 6. Pre-launch verification checklist

Run all of these on the fork before going live:

1. **Types** — `npm run typecheck` (tsc) exits 0.
2. **Tests** — `npm test` fully green. Tests are CORE: a fork that breaks
   them changed something it shouldn't have. Config/content mistakes surface
   here too (schema tests parse `store.config.ts`).
3. **Degraded build** — `npm run build` exits 0 **with the database
   unreachable**. The catalog routes must render their degraded
   ("temporarily unavailable") state, never crash the build. This is a core
   guarantee; if the build fails, the fork broke a CORE file.
4. **Seeded visual pass** — with the DB migrated and seeded, click through
   `/` (landing), `/<catalogRouteLabel>` (listing), a category filter
   (`…/c/<category-slug>`), a product page, and `/about`; capture screenshots
   for the shop's records. Verify every image referenced in `landing.json`
   and `seed.ts` actually resolves (a bad name 404s from
   `/api/content-images/`).
5. **Payments (if `features.payNow`)** — one sandbox end-to-end payment:
   Pay Now → gateway → return page shows the verified state, webhook flips
   the order via the signature-checked handler.
