# Session Report — M4 UI Template closed, baseline established

**Date:** 2026-07-30
**Repo:** storeforge
**Milestone:** M4 — UI Template (Polywood skeleton) → **closed**
**Commits:** 27 across 6 branches
**`main`:** untouched at `094d0b2` — nothing merged yet

---

## 1. Executive summary

The session began as a question about what the storefront actually looks like and ended with a complete, tested, fork-ready storefront baseline. Three workstreams ran in parallel:

| Workstream | Outcome |
| --- | --- |
| M4 delivery (5-round prompt chain) | Polywood-derived UI became the project's baseline: 46 components, 5 route types, 516 tests, 92.79% statement coverage |
| Strategic pivot | Template variant → **fork baseline**: `main` *is* the product, new stores are forks |
| Process tooling | New `progress-canvas` skill; `quality-prompt-builder` gained a universal commit mandate |

Headline: **210 → 516 tests**, with two security-relevant Criticals fixed that no prompt had asked for.

---

## 2. M4 chain — round by round

### R1 · Analysis — `docs/polywood-skeleton` (`4264c17`, `c8681b2`)

Teardown of polywood.com into a 587-line specification at `docs/reference/polywood/POLYWOOD_SKELETON.md`: 39-component inventory, per-page anatomy, shared primitives, responsive matrices. Evidence: 18/18 page × viewport screenshot cells (6 page types × 3 viewports) plus interaction states.

The round produced a 51-row mapping table — Polywood feature → storeforge verdict — of which 15 rows required a human scope decision rather than a builder verdict.

### Scope adjudication (human, mid-chain)

All 15 open rows were resolved before any UI was written. Four went to the user directly; every recommended default was taken:

| Question | Decision |
| --- | --- |
| Site search | Deferred to post-v1 |
| PLP filtering | Sort only — no facet model |
| Product variants | Stay single-SKU |
| Email capture / newsletter | Both deferred |

Eleven further verdicts were settled by the builder against existing project scope: wishlist and reviews out; testimonials and utility links as config slots; simple dropdown navigation instead of a mega-menu; featured carousel in; category cross-sell in.

### R2 · Scaffolding — `feat/m4-r2-template-scaffold` (`ddbb293`…`df9f6ba`, 4 commits)

46 presentational components plus Zod config and content slots, deliberately logic-free:

- **35 `TODO(M4-R3)` markers** — the next round's mechanical specification
- **14 `TODO(post-v1)` markers** — the debt ledger, never to be resolved in this milestone

All five verifications green. The round correctly refused to touch the uncommitted M3 payments files, routing the config extension into a new `template.ts` instead of editing the dirty `schema.ts`.

### R3 · Implementation — `feat/m4-r3-baseline-implementation` (`562691a`…`08104b3`, 8 commits)

The round where the pivot landed:

- **35/35 markers resolved** — `git grep` census = 0. Interactivity, client boundaries, responsive deltas.
- **Flatten:** `src/components/template/` → `src/components/` via `git mv` as a pure-move commit, so history is preserved and every commit compiles.
- **Legacy UI deleted:** `CatalogView`, `ProductCard`, `CatalogUnavailable`. Degraded and empty states moved into the templates that own them.
- **Routes wired:** `SiteShell` in `layout.tsx`; four page templates mounted on `/`, `/[catalog]`, `/[catalog]/c/[category]`, `/[catalog]/[slug]`, plus a new `/about` backed by `content/pages/about.json`.
- **Schema folded:** `template.ts` merged into `schema.ts` as the baseline schema (`1c06520`).
- **Evidence:** 12/12 seeded screenshots at 390/768/1440 in `docs/reference/m4-r3-evidence/`.

Commit sequence: flatten (`562691a`) → primitives (`094fc4b`) → layout/nav (`6627c02`) → sections (`bace502`) → config + demo data (`1c06520`) → route mounting (`1ebd85a`) → legacy removal (`b5b76f5`) → evidence (`08104b3`).

### R4 · Test Generation — `test/m4-r4-baseline-coverage` (`cf22138`…`84a9538`, 5 commits)

**+269 tests → 479**, with zero production edits — the diff was test files plus one `vitest.config.ts` include glob.

The executing agent caught an error in the prompt: it asserted a JSDOM environment, but the repo runs Vitest under `node` with no DOM library installed. Rather than installing dependencies unasked, it reported five event-driven behaviors as **BLOCKED** (sticky header, drawer focus trap/Esc/backdrop/scroll-lock, accordion click, gallery stage switching, CardSlider paging/matchMedia).

Mutation spot-checks proved the suite bites:

| Mutation | Failures produced |
| --- | --- |
| Inverted `aria-expanded` | 2 |
| Removed a slot guard | 1 |
| Pagination off-by-one | 10 |

All reverted; final re-run 479/479. Five defects were logged without being fixed, by design.

### R5 · Review & Fix — `fix/m4-r5-review-close` (`a3f5a19`…`6f12942`, 7 commits)

Chain terminator. All prior claims were verified against the artifact first — five literal greps (marker census, legacy purge, flatten completeness, R4 diff scope), 5/5 PASS, no drift.

**Two Criticals found by review, neither in any prompt's specification.** Both matter specifically because this repository is a fork target:

1. **`javascript:` injection via fork config.** A fork's `store.config.ts` could route a script URL into an `href` or `src`. Fixed in `aea782e` with a scheme allow-list (`http`, `https`, `mailto`, `tel`, plus relative) and control-character normalization to defeat `jav\tascript:` evasion. Applied to `templateLink.href`, `announcement.href`, `logo.src`, social hrefs and all content `ctaHref` fields. Guarded by a rejection/acceptance matrix.
2. **The shipped config was already misconfigured.** `store.config.ts` carried `chatdaddy: { enabled: true }` with no `widgetId` — the exact silent-misconfiguration defect, live in the repository. Flipped to `enabled: false` (no behavior change, since it was already silently ignored) and `superRefine` now makes the posture unshippable.

**Five R4 defects closed:**

| Defect | Resolution |
| --- | --- |
| (a) DrawerShell no focus return | Fixed — `openerRef` captures `document.activeElement`, cleanup restores focus on Esc/backdrop/× (3 tests, one per close path) |
| (b) Accordion panel always mounted | Resolved-by-decision — CSS grid-rows animation is animatable and mounted content stays crawlable; pinned by a test |
| (c) Zod discarded authored messages | Fixed — `required_error` via a `requiredString` helper across config and content schemas |
| (d) ChatDaddy silent misconfiguration | Fixed — `superRefine` with an authored error; became this round's negative test |
| (e) Lenient `parsePageParam` | Fixed — `/^\d+$/` guard; `2zz` and `1.5` now fall back to page 1 |

**Baseline deliverables:** `docs/FORK_PLAYBOOK.md`, a README "Forking this template" pointer (README created — none existed), and `docs/reference/m4-deferred-ledger.md` with 34 rows: 17 markers (14 components + 3 M3 HitPay), a 9-row browser-only backlog, 5 R4 not-attempted items, 3 deferred R5 findings.

**Observability fix:** `db.test.ts` asserts Prisma `$on` subscription and logger calls. R5 also corrected an imprecise R4 claim — `catalog.query_failed` *was* already asserted at `catalog.test.ts:142-159`.

---

## 3. The strategic pivot

Mid-session the user reframed the milestone: *"instead of this become a template branch, i want this to become the baseline, the main skeleton that i can fork to make a new complete website with product & stuff."*

This changed R3 from an **additive** round to a **replacing** one:

- Legacy showcase UI deleted rather than left alongside
- Components flattened out of `template/` into `src/components/` (human decision: flatten over keeping the subdirectory)
- Config folded as *the* schema, not a template extension
- Demo data reframed as the example store every fork overwrites

The architecture already pointed this way — the pivot's real value was preventing a maintained side-variant while `main` continued shipping the older bare UI. Recorded as project memory: `main` is the fork baseline, not a template-variant branch.

---

## 4. Gate handling

The user challenged a 🔴 human gate: *"what is it that human actually need to do? if purely commit and push, please handle it."*

The challenge was correct — the prompt-builder skill's own rule is that agent-serviceable checks are not human gates. The entire M3 payments implementation (31 files, +2,580/−81 lines: Billplz adapter, signature verification, webhook idempotency, orders, structured logging) was sitting uncommitted while R2 committed around it.

Action taken directly: branch `wip/m3-payments`, commit `1b5d6a2` "wip(m3): checkpoint commerce-lite payments work", pushed to origin with `-u`, `.env` and inspection artifacts excluded, R2 branch tree left clean.

The genuinely human portion — *checkpoint now vs. land M3 properly first* — was the only part that stayed with the user, and remains open (§7).

---

## 5. Process tooling built

### `progress-canvas` skill (new)

Created after the canvas was flagged first as unreadable, then as wrong-themed. Root causes fixed:

- **Tailwind classes do not render in the Canvas preview panel** → inline styles only
- **Dark theme always** — matching the user's existing project canvases

Architecture modeled on the `wedding-studio` canvas: strict data/UI separation, so syncs edit only typed data blocks and never the render section. Artifacts: `SKILL.md` plus a `template.canvas.tsx` golden template. The storeforge canvas was migrated onto it and synced on every chain event this session (prompt emitted / report received).

### `quality-prompt-builder` skill (updated)

The commit requirement was chain-only; per user instruction it became a **universal commit mandate**: every generated prompt — chained or standalone, including Debug & Explain — must instruct the executing agent to commit before finishing, split into a few logical commits with meaningful conventional messages, never one blob, never secrets or env files. Encoded in both `SKILL.md` and `reference.md`.

---

## 6. Independent verification

Re-verified after the R5 report, not taken on trust:

| Check | Result |
| --- | --- |
| Components on disk | 46 `.tsx` — matches report |
| R3 screenshot evidence | 12 files present |
| Artifacts | `FORK_PLAYBOOK.md`, `m4-deferred-ledger.md`, `README.md` all present |
| Branch / commit topology | 27 commits, 6 branches, `main` untouched at `094d0b2` |
| Full suite | 25 files / 516 tests passed, exit 0 (via `--pool=threads --no-file-parallelism`) |

### R5-reported verifications

| Verification | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0, empty output |
| `npm test` | 25 files / 516 tests |
| Degraded build (unreachable DB) | exit 0, 8/8 static pages, `catalog.query_failed` logged during prerender |
| `npm run test:coverage` | 92.79% stmts · 88.73% branch · 90.05% funcs · 94.03% lines |
| Negative test (chatdaddy misconfig) | Loader threw; build cannot continue; shipped config untouched |
| Marker census | `TODO(M4-R3)` = 0; `TODO(post-v1)` = 14 components + 3 lib |

Coverage by area: `components/pages|plp|home|content` 100% stmts; `primitives` 91.66%; `pdp` 90.69%; `layout` 63.21% (SiteShell/NavDrawer composition — browser-round territory); `lib/catalog|config|orders|payments` 100%.

### Finding: `npm test` is flaky on Windows

A plain `npm test` run produced **24 files / 498 tests and exit code 1**, with `[vitest-pool-runner]: Timeout waiting for worker to respond`. The 18 missing tests are exactly the new jsdom event-behaviors file: its worker exceeds Vitest's hardcoded 60-second handshake timeout under the default forks pool. With `--pool=threads --no-file-parallelism` the suite is a clean 516/516.

R5 encountered the same flake and applied those flags to `test:coverage` only, deliberately leaving `npm test` on parallel forks. The R5 report's "516/516, exit 0" is therefore reproducible — but not through the command a developer or CI actually runs.

**Recommended fix:** apply the same flags to the `test` script. Not applied yet, since pool choice affects every run and the split was a deliberate R5 decision.

---

## 7. Open items

| # | Item | Priority |
| --- | --- | --- |
| 1 | **Land M3 first.** `wip/m3-payments` (`1b5d6a2`) is an ancestor of the M4 lineage — PR M4 first and unreviewed payments code enters protected `main` silently. | 🔴 |
| 2 | **PR the M4 lineage → `main`** — `fix/m4-r5-review-close` @ `6f12942` (26 commits). | 🔴 |
| 3 | **Mark the repo as a GitHub template repository** — Settings → General, after M4 lands. | 🟡 |
| 4 | `npm test` pool fix (§6). | 🟡 |
| 5 | Delete 7 root `screenshot_*.png` inspection artifacts. | 🟢 |
| 6 | `components/layout` coverage at 63% — browser-round territory, already in the ledger. | 🟢 |

**Next natural chain:** a Playwright verification round covering real breakpoint reflow, swipe physics, motion-reduce suppression, `next/image` and ISR semantics, hydration, iOS scroll-lock. Its specification already exists as ledger §2, so that chain starts at Test Generation rather than Analysis.

---

## 8. Closure assessment

M4's done-when — *responsive template renders all page types from config, matching the skeleton spec, tests green* — is met:

- **Renders all page types from config:** the degraded-DB production build generates all 8 routes purely from `store.config.ts` plus content files, exit 0, with `catalog.query_failed` logged — proving config-driven rendering with no live dependency.
- **Matches the skeleton spec:** marker census exact, legacy purge and flatten proven by grep, all five R4 defects closed or decision-recorded, R4's five blocked behaviors now test-proven.
- **Tests green:** 25 files / 516 tests, `tsc` clean, coverage baseline recorded.

What keeps it from a pristine yes — accepted, inventoried, not blocking: every piece of evidence produced this session is **deterministic-environment** evidence. JSDOM markup, class tokens, mocked boundaries, static screenshots. Real layout reflow, gesture physics, motion-reduce suppression, `next/image`/ISR semantics and hydration remain browser-unverified until the Playwright round, and `components/layout` coverage reflects that same boundary.

R5 stated this plainly rather than claiming a clean pass, which is the correct posture — and the reason the deferred ledger exists.

**M4 is closed.**
