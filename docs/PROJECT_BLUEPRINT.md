# storeforge — Project Blueprint

> **Status:** Draft v1.3 — M1 Foundation and M2 Catalog & Showcase implemented, tested (Vitest suite) and review-closed; §4.2 illustrative config updated to the namespaced `identity.*` shape shipped in code (see §9: namespaced sections); database hosting decision adopted — **Neon** for deployed environments, local PostgreSQL for dev (see §5.1, §8)
> **Last updated:** 2026-07-28

---

## 1. Vision

**storeforge is a white-label, web-based e-commerce template — one codebase that spawns many independent product/service-selling websites.**

It is *not* a single storefront, and *not* a multi-tenant marketplace. It is the foundational source code — core logic, components, and structure built once — that gets forked, configured, and deployed as separate, standalone websites for different brands, clients, or niches.

```
                    ┌──> Shop A (brand X, Billplz, services)
storeforge (core) ──┼──> Shop B (brand Y, HitPay, products)
                    └──> Shop C (brand Z, minimal showcase)
```

**One codebase → many different e-commerce sites.**

### Guiding principles

1. **Template-first, not site-first** — every design decision must serve the "many sites" model.
2. **Config-driven customization** — a new shop should be a "fill in the blanks" exercise, not a code rewrite.
3. **Strict core/customization boundary** — forks touch config and content, never core logic.
4. **Upgrade-safe forks** — template improvements must be mergeable into already-deployed shops with minimal conflict.
5. **Showcase quality over commerce complexity** — presentation is the product; the backend stays light.

---

## 2. What Each Deployed Site Is

Every site generated from storeforge is primarily a **product / service showcase website** with light commerce capability:

- **Showcase**: product galleries, service listings ("list of services we do"), landing/marketing sections.
- **Light backend**: catalog data, inquiries, and payment records — no heavy commerce operations.
- **Customer support**: external **ChatDaddy** widget (WhatsApp-based chat) — zero backend involvement.
- **Payments**: external redirect-based gateway — **Billplz** (stakeholder's current plan) or **HitPay** (alternative candidate); final choice deliberately deferred via an adapter design.
- **Standalone**: each shop has its own database, its own deployment, its own credentials. No shared runtime.

### Explicit non-goals

| Non-goal | Why |
|---|---|
| Multi-tenant SaaS platform | Each shop is a separate fork + deployment by design |
| Heavy commerce engine (inventory sync, warehousing, fulfillment) | Out of scope — shops are showcase-first |
| Customer account system / auth-heavy features | Not needed for showcase + pay flows (may revisit later) |
| Built-in support chat | Delegated to ChatDaddy |
| Building our own payment processing | Delegated to Billplz / HitPay hosted pages |
| Shared central admin across shops | Violates the standalone principle |

---

## 3. Tech Stack (Decided)

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **Next.js (App Router)** | SSR/SSG/ISR per page; ISR ideal for product pages; largest e-commerce ecosystem; React familiarity for handoff |
| Language | **TypeScript** | Type-safe config surface; build-time failure for misconfigured forks |
| Styling | **Tailwind CSS** | Theming via design tokens / CSS variables — core of the white-label story |
| Config validation | **Zod** | `store.config.ts` validated at build time — misconfiguration fails loudly, early |
| Client state | **Zustand** (or React Context) | Lightweight cart/UI state |
| ORM / DB | **Prisma + PostgreSQL** | Self-contained per shop; consistent with our other projects |
| DB hosting | **Neon** (deployed envs) / **local PostgreSQL** (dev) | Serverless Postgres per fork; pooled connections fit Vercel serverless; DB branching mirrors GitHub Flow (see §5.1) |
| Testing | **Vitest** (+ `@vitest/coverage-v8`) | Decided at M2 test round: deterministic unit suite, boundary mocks only, passes with the DB down — CI never needs Postgres |
| Payments | **Billplz / HitPay adapters** | Redirect + webhook pattern; per-shop selection via config |
| Support | **ChatDaddy embed** | Config-gated third-party script |

---

## 4. Architecture

### 4.1 The customization surface

The single most important boundary in the project. A fork should only ever need to touch:

```
store.config.ts     ← ALL branding, theming, features, provider selection
/content            ← copy, images, marketing sections (if file-based)
Database seed       ← per-shop catalog data (products/services)
.env                ← secrets (DB URL, payment API keys)
```

Everything else is **core** and must remain untouched in forks so that
`git merge upstream/main` stays clean and shops can absorb template upgrades.

### 4.2 `store.config.ts` — the single source of customization

One typed, Zod-validated file drives the entire shop identity:

```ts
// Implemented schema shape (M1) — identity fields are namespaced under
// `identity.*`, consistent with §9's "namespaced sections" mitigation.
export default defineStore({
  // Identity
  identity: {
    name: "Aurora Services",
    description: "…",
    locale: "en-MY",
    currency: "MYR",
  },

  // Theming (design tokens → Tailwind/CSS variables)
  theme: {
    primary: "#7c3aed",
    radius: "0.5rem",
    font: "Inter",
  },

  // Payments — provider chosen per shop, decision deferred safely
  payment: {
    provider: "billplz",          // or "hitpay"
    // provider-specific fields validated per adapter schema
  },

  // Support
  support: {
    chatdaddy: { enabled: true, widgetId: "…" },
  },

  // Feature flags — one codebase, minimal boutique → full store
  features: {
    cart: false,                  // some shops only need "Request Quote" / "Pay Now"
    reviews: false,
    wishlist: false,
    inquiryForm: true,
  },
})
```

**Design rules:**
- Build fails with a human-readable error if config is invalid ("`currency` is required").
- No brand string, color, or provider key may be hardcoded in core components — everything flows from config.
- Feature flags gate whole modules so a service-showcase shop and a product shop share one codebase without divergence.

### 4.3 `PaymentProvider` abstraction

Both Billplz and HitPay follow the same lifecycle:
**create payment → redirect customer to hosted page → webhook confirms → update order status.**

Core defines a thin contract; adapters implement it:

```ts
interface PaymentProvider {
  createPayment(order: OrderInput): Promise<{ redirectUrl: string }>
  verifyWebhook(request: Request): Promise<PaymentResult>
}
```

- Ships with **two built-in adapters**: `billplz`, `hitpay`.
- Shop selects one in `store.config.ts`; switching is a config change, not a refactor.
- Webhook endpoints are provider-routed core code — forks never touch them.

**Provider comparison (for per-shop selection guidance):**

| | Billplz | HitPay |
|---|---|---|
| Market | Malaysia | SG-based, strong MY support |
| Methods | FPX-centric | FPX, cards, DuitNow QR, e-wallets, BNPL |
| Fees | Flat ~RM1.10–1.50/FPX txn (great for high-ticket) | Percentage per method, no fixed fees |
| Fit | MY customers, online banking, cost-sensitive | Broader methods, cross-border |

### 4.4 Third-party embeds (ChatDaddy pattern)

ChatDaddy is a config-gated script embed rendered conditionally in the root layout.
The same pattern (config block → conditional script injection) will accommodate future
embeds: analytics, Meta Pixel, etc. Zero backend involvement.

### 4.5 Data layer (light by design)

Prisma + PostgreSQL, one database per shop. Initial entities (indicative):

| Entity | Purpose |
|---|---|
| `Product` / `Service` | Catalog items — name, description, images, price, category, showcase metadata |
| `Category` | Catalog organization |
| `Inquiry` | "Request quote" / contact submissions |
| `Order` | Payment intents — line items, amount, status |
| `PaymentRecord` | Gateway reference, webhook-confirmed status transitions |

Explicitly *not* modeled (for now): customer accounts, inventory levels, shipping, fulfillment.

### 4.6 Indicative folder structure

```
storeforge/
├── store.config.ts            # ← THE customization file (per fork)
├── content/                   # ← per-fork copy/images (if file-based)
├── prisma/
│   ├── schema.prisma          # core data model
│   └── seed.ts                # per-shop catalog seeding
├── src/
│   ├── app/                   # Next.js App Router (routes, layouts, webhook endpoints)
│   ├── components/            # core UI — themed via tokens, never hardcoded brands
│   ├── lib/
│   │   ├── config/            # Zod schema + config loader
│   │   ├── payments/          # PaymentProvider interface + billplz/ + hitpay/
│   │   └── db/                # Prisma client
│   └── styles/                # Tailwind + CSS variable theming layer
├── docs/                      # this blueprint & future docs
└── .env.example               # documented secrets surface
```

---

## 5. The Fork Lifecycle (Operating Model)

How a new shop comes to life — the workflow this template optimizes for:

1. **Fork/clone** storeforge.
2. **Configure** — edit `store.config.ts` (name, theme, currency, payment provider, features).
3. **Content** — swap `/content` assets and seed the catalog (products/services).
4. **Secrets** — fill `.env` (database URL, Billplz/HitPay keys, ChatDaddy ID).
5. **Deploy** — standalone deployment (Vercel assumed) + a dedicated **Neon project** for this shop (any Postgres host also works — see §5.1).
6. **Upgrade later** — `git merge upstream/main` pulls template improvements; stays clean because the fork only touched config/content/seed/env.

**Target: a new shop live in hours, not days.**

### 5.1 Environments & database strategy (per fork)

One codebase, one migration history — environments are separated purely by
environment variables (`DATABASE_URL` et al.), never by env-specific code.

| Environment | App deployment | Database | Purpose |
|---|---|---|---|
| **Dev** | `localhost:3000` | Local PostgreSQL (Docker) | Day-to-day coding; free `prisma migrate dev` / `migrate reset`; works offline |
| **Preview / SIM** | Vercel Preview (per feature branch) | Neon — shared SIM project *(start here)* or per-branch Neon DB branch *(later)* | Publicly reachable URL for real gateway callbacks (Billplz sandbox webhooks); rehearse migrations before prod |
| **Prod** | Vercel Production (`main`) | Neon main branch | Live shop |

**Branching model (GitHub Flow):** `main` is always deployable and maps to
Prod. Features develop on `feature/*` branches against local Postgres; each
pushed branch gets a Vercel Preview wired to the SIM database. Merge to
`main` releases to Prod.

**Migration lifecycle** — the same migration file is promoted through all
three databases, so by the time it reaches Prod it has already executed twice:

```
Dev:      prisma migrate dev      → authors + tests the migration locally
SIM:      prisma migrate deploy   → applies it to the Neon SIM database
Prod:     prisma migrate deploy   → applies the identical file to Neon main
```

**Neon connection rules (serverless):**
- Use Neon's **pooled** connection string (`-pooler` host) for the app's
  `DATABASE_URL` — Vercel serverless functions exhaust direct connections.
- Use the **direct** (non-pooled) string for `prisma migrate deploy`
  (Prisma's `directUrl` field).
- Neon URLs include `sslmode=require` — keep it.
- Experimental migrations never run against Prod; only vetted files that
  survived Dev and SIM reach Neon main via `migrate deploy`.

Upgrade path (deliberate, not required for v1): adopt the Neon–Vercel
integration so every feature branch gets an isolated copy-on-write DB branch of
Prod, replacing the shared SIM database.

---

## 6. Goals & Success Criteria

### Goals

| # | Goal | Measure |
|---|---|---|
| G1 | Rapid shop spin-up | Fork → configured → deployed in < 1 day, mostly config/content work |
| G2 | Upgrade-safe forks | Template update merges into a customized fork without core conflicts |
| G3 | Build-time safety | Invalid config fails the build with clear, human-readable errors |
| G4 | Payment flexibility | Billplz ↔ HitPay switch = config-only change; both adapters proven with sandbox txns |
| G5 | Showcase quality | Polished, re-skinnable presentation layer (galleries, service listings, landing sections) |
| G6 | Feature-flag breadth | Same codebase serves a minimal quote-only site and a cart-enabled store |

### Definition of "template v1 complete"

- [ ] `store.config.ts` schema (Zod) covering identity, theme, payment, support, features
- [ ] Theming pipeline: config tokens → CSS variables → Tailwind
- [ ] Prisma schema + seed workflow for per-shop catalogs
- [ ] Core pages: home/landing, product/service listing, detail page, inquiry/contact
- [ ] `PaymentProvider` contract + Billplz adapter + HitPay adapter (sandbox-verified)
- [ ] Order + payment-record flow with webhook confirmation
- [ ] ChatDaddy config-gated embed
- [ ] Feature flags wired: `cart`, `inquiryForm` at minimum
- [ ] `.env.example` + fork setup documentation
- [ ] One demo shop deployed end-to-end as proof of the fork lifecycle

---

## 7. Roadmap (Milestones)

| Milestone | Scope | Outcome |
|---|---|---|
| **M1 — Foundation** | Scaffold Next.js + TS + Tailwind; config schema + loader; theming pipeline; folder structure | Build fails on bad config; theme demonstrably driven by config |
| **M2 — Catalog & Showcase** | Prisma schema, seed workflow; listing/detail/landing pages; content structure | A themed showcase site renders real catalog data |
| **M3 — Commerce Lite** | Order model; `PaymentProvider` contract; Billplz + HitPay adapters; webhook endpoints; optional cart behind flag | Sandbox payment completes end-to-end on both providers |
| **M4 — Integrations & Polish** | ChatDaddy embed; inquiry form; SEO/meta from config; analytics embed pattern | Shop is customer-ready |
| **M5 — Fork Proof** | Fork the template, configure a second demo shop, deploy both; document the lifecycle | The one-codebase-many-sites claim is demonstrated, not assumed |

---

## 8. Open Decisions

Tracked here so they're deliberate, not accidental:

| Decision | Status | Notes |
|---|---|---|
| Payment gateway per first shop | **Resolved (M3)** — Billplz (stakeholder decision) | Shipped in M3: Billplz adapter implements the full create-bill → hosted checkout → X Signature webhook flow; HitPay is deferred post-v1 as a config-selectable `NotImplementedError` stub, so switching remains a config + adapter change |
| Catalog authoring: DB-only vs file-based (MDX/JSON) content | **Resolved (M2)** — DB via `prisma/seed.ts`; landing copy stays file-based in `/content` (JSON) | Shipped in M2: catalog rows seed the DB, marketing copy lives in `content/landing.json` — both inside the fork boundary |
| Cart as v1 feature or flag-off by default | Leaning flag-off | Showcase-first shops likely need "Pay Now"/"Request Quote" more than a cart |
| Hosting target for first deployment | Open | Vercel assumed; any Node/Docker host works |
| Database hosting for deployed environments | **Resolved (M3+)** — Neon serverless PostgreSQL, one project per fork | Local PostgreSQL stays for dev; Preview/SIM + Prod run on Neon with pooled connections (§5.1). Plain-Postgres hosts remain supported since the surface is just `DATABASE_URL` |
| Admin interface for catalog edits | Deferred | Seed scripts + Prisma Studio may suffice for v1 |

---

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Forks editing core files "just this once" | Breaks upgrade path (G2) | Document the boundary hard; keep config surface rich enough that overrides are rarely needed |
| Payment provider API changes | Broken checkout in deployed shops | Adapters isolate blast radius; version-pin and sandbox-test per release |
| Config schema growing into a god-object | Unmaintainable customization surface | Namespaced sections (identity/theme/payment/support/features); each validated independently |
| Theming too shallow for real brand differences | Forks forced into custom CSS in core files | Design tokens must cover color, typography, radius, spacing from day one; component overrides as escape hatch |
| Webhook reliability (missed confirmations) | Orders stuck unpaid | Idempotent webhook handlers + manual reconciliation query documented |
| Serverless connection exhaustion (Vercel × Postgres) | Intermittent `too many connections` errors in prod | Neon pooled connection string for the app; direct URL reserved for migrations (§5.1) |

---

*This document is the source of truth for project intent. M1 (Foundation) and M2 (Catalog & Showcase) are implemented and review-closed; the next step is the M3 (Commerce Lite) implementation plan.*
