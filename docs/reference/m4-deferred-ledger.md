# M4 Deferred-Work Ledger

> **Round:** M4-R5 (milestone close) · **Branch:** `fix/m4-r5-review-close` · **Date:** 2026-07-30
> The chain terminator's deliverable: every piece of work M4 knowingly did **not** do, in one place,
> so post-v1 rounds start from an inventory instead of archaeology. Markers are inventoried here,
> never resolved by this round (census pinned: **14** under `src/components/` + **3** M3 = **17**).

---

## 1. `TODO(post-v1)` marker census — 17 markers

### 1a. Components (14) — deferred by the M4 scope adjudication

| # | File | Marker text (abridged) | Scope of the deferred work |
|---|------|------------------------|----------------------------|
| 1 | `src/components/home/index.ts:3` | "email-capture tail block and newsletter modal are deferred — TODO(post-v1) slot lives in SiteFooter" | Home email-capture section + newsletter modal (adjudication rows 8–9; needs a marketing integration). |
| 2 | `src/components/layout/NavDrawer.tsx:33` | "embedded search field at the drawer head — deferred with the header search (adjudication rows 3–4)" | Search input inside the mobile nav drawer. |
| 3 | `src/components/layout/NavDropdown.tsx:4` | "(mega-menu with promo cards) is TODO(post-v1) and gets no component" | Mega-menu variant of the desktop nav dropdown. |
| 4 | `src/components/layout/NavDropdown.tsx:63` | "mega-menu upgrade — lifestyle image column and promo cards (spec §1.3) once a promo content source exists" | Promo-card/image columns in the dropdown panel; blocked on a promo content model. |
| 5 | `src/components/layout/SiteFooter.tsx:24` | "email-capture block mounts here, above the link groups — deferred by adjudication rows 8–9" | Footer newsletter signup block (mount point reserved). |
| 6 | `src/components/layout/SiteHeader.tsx:72` | "header search (pill + suggestion panel, spec §1.4) — deferred by adjudication rows 3–4; this slot is its mount point" | Header search pill + suggestion panel (right slot reserved). |
| 7 | `src/components/pages/CatalogListingTemplate.tsx:5` | "(facet filtering is) TODO(post-v1). Owns the degraded/empty states so the routes stay thin" | Facet filtering wiring into the PLP template. |
| 8 | `src/components/pages/HomeTemplate.tsx:105` | "email-capture tail block + newsletter modal (adjudication rows 8–9) — footer slot reserved in SiteFooter" | Home-template tail section for email capture. |
| 9 | `src/components/pages/ProductDetailTemplate.tsx:76` | "'recently viewed' / 'accessories' cross-sell tabs (adjudication row 14) — needs product-relation data" | PDP cross-sell tab rails; blocked on a product-relation model. |
| 10 | `src/components/pdp/ProductAccordions.tsx:24` | "add-ons cross-sell accordion (spec §5.1; adjudication row 13) — needs a product-relation model" | Add-ons accordion on the PDP. |
| 11 | `src/components/pdp/index.ts:4` | "'recently viewed' / 'accessories' rails are TODO(post-v1) and the Reviews & Questions system is omitted (row 15)" | Barrel-level note for rows 13–15 deferrals. |
| 12 | `src/components/plp/FilterPanelSlot.tsx:8` | "facet sidebar/drawer (facet groups, counts, APPLY/CLEAR — spec §3.4) once an attribute model exists" | Full facet filter panel (desktop sidebar pushes grid 4→3 cols; mobile via DrawerShell). Blocked on an attribute model. |
| 13 | `src/components/plp/PLPHeader.tsx:23` | "featured-collections chip row + carousel (spec §3.1 section 4) — deferred by adjudication row 10 (needs a sub-collection curation model)" | PLP featured-collections band. |
| 14 | `src/components/types.ts:26` | "mega-menu with promo cards is TODO(post-v1) per the scope adjudication" | Type-level note: `TemplateNavItem` intentionally has no promo-card fields. |

### 1b. M3 library code (3) — HitPay provider stub

| # | File | Marker text (abridged) | Scope |
|---|------|------------------------|-------|
| 15 | `src/lib/config/schema.ts:86` | "finalize HitPay-specific non-secret fields — deferred at M3 because the first shop ships on Billplz (blueprint §8)" | HitPay config-surface design. |
| 16 | `src/lib/payments/hitpay/index.ts:14` | "create a HitPay payment request via API (env: HITPAY_API_KEY) and return the hosted checkout url" | HitPay create-payment adapter implementation. |
| 17 | `src/lib/payments/hitpay/index.ts:22` | "verify the HMAC signature (env: HITPAY_WEBHOOK_SALT) and normalize the webhook payload into PaymentResult" | HitPay webhook verification adapter. |

---

## 2. Browser-only verification backlog — the Playwright round's spec

The M4-R4/R5 suites are deterministic (node + jsdom). jsdom has **no layout engine**: R5's
event-driven tests stub scroll geometry and matchMedia, so they prove event wiring and state
transitions — not rendering physics. The following can only be verified in a real browser:

| Item | What must be proven | Current best coverage |
|------|---------------------|----------------------|
| Real breakpoint layout | Grid/stack layouts actually reflow at 390/768/1024/1440 (Tailwind `sm:`–`lg:` classes take effect) | Class-string assertions (responsive-variants suite) + R3 screenshot evidence |
| Swipe gestures | Touch-drag paging on ProductGallery mobile track and CardSlider (CSS scroll-snap physics) | Scroll-event simulation with stubbed geometry (event-behaviors suite) |
| `motion-reduce` suppression | OS-level reduced-motion actually suppresses transitions (`motion-reduce:transition-none`) and CardSlider jumps instantly | Class presence asserted; `matchMedia` branch tested with a mock |
| `next/image` semantics | Image optimization pipeline, `fill`/`sizes` behavior, lazy loading (HeroBanner, ProductCard, SiteHeader logo) | Markup-level prop assertions only; `unoptimized` used for local SVGs |
| ISR / caching semantics | `revalidate` behavior of catalog routes against a live DB | Not covered by any test (build-time verification only) |
| Sticky positioning | `sticky top-0` header actually pins + condenses smoothly on real scroll | Condensed-state class toggle proven in jsdom (scrollY stub) |
| Focus-visible styling | Keyboard focus rings render acceptably across the chrome | Focus *order* and trap proven in jsdom; visuals unproven |
| Hydration | Server-rendered markup hydrates without mismatch warnings across the 13 client components | `react-dom/server` render only (no client runtime) |
| Scroll-lock UX | Body scroll-lock on DrawerShell feels correct on iOS Safari (overflow quirks) | `overflow` style toggle proven in jsdom |

## 3. R4 not-attempted items (carried forward unchanged)

- **Visual regression** (screenshot diffing) — rejected in R4 as tooling-heavy for a fork baseline; Playwright round decides.
- **Automated a11y audit** (axe/pa11y sweep) — ARIA contracts are hand-asserted per component; a full audit needs a browser.
- **Performance profiling** (LCP/CLS budgets, bundle-size guardrails) — no budget exists yet; numbers should be set post-v1 from the seeded demo shop.
- **Mutation testing at scale** — R4 ran a 3-mutation spot-check only; a Stryker-style sweep was deemed out of scope.
- **`src/app/` route-handler E2E** (real HTTP, real DB) — routes are covered by boundary-mocked smoke tests; live-stack E2E belongs to the Playwright round.

## 4. Deferred CSPMO findings from the R5 review (new this round)

| Finding | Severity | Why deferred |
|---------|----------|--------------|
| `HeroBanner`/`SiteHeader` logo use `unoptimized` on `next/image` | Nice-to-have | Correct for local SVG assets (the shipped content); revisit only if forks ship raster photography — then `sizes` tuning belongs with the Playwright/perf round. |
| `SwatchGroup`, `NavDropdown` are client components that could arguably be server + CSS | Suggestion | Hover/focus state and selection callbacks justify the boundary today; collapsing them is a refactor with no measured win — needs the perf round's numbers first. |
| Route-level assertion that the degraded path *logs* (`catalog.query_failed`) | Suggestion | Already asserted at the owning layer (`catalog.test.ts`); the route suites mock `@/lib/catalog` wholesale, so a route-level logger assertion would only re-test the mock. |

**Row counts:** 17 markers + 9 browser-backlog rows + 5 not-attempted + 3 deferred findings = **34 ledger rows**.
