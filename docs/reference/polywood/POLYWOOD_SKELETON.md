# POLYWOOD.com — Layout Skeleton Specification

> **Round deliverable — source-of-truth for the component-scaffolding round.**
> Structure-only extraction of https://www.polywood.com/ (captured 2026-07-30, headless
> Edge/Chromium via playwright-core). No Polywood copywriting, product photography, CSS,
> or brand assets may ship in any storeforge artifact; screenshots under
> `docs/reference/polywood/screenshots/` are **internal analysis evidence only**.
>
> storeforge scope guards honored throughout: **no on-site cart/checkout** (payments are
> an external redirect gateway) and **support = external ChatDaddy widget** (no in-house
> help center). Ambiguous scope rows are flagged `NEEDS-HUMAN-DECISION`, never decided here.

---

## 0. Coverage matrix (evidence index)

Viewports: **mobile 390×844**, **tablet 768×1024**, **desktop 1440×900**. All full-page
captures unless noted. Every structural claim in this spec traces to one of these files.

| Page type | URL captured | mobile | tablet | desktop |
|---|---|---|---|---|
| Homepage | `polywood.com/` | CAPTURED `homepage-mobile.png` | CAPTURED `homepage-tablet.png` | CAPTURED `homepage-desktop.png` |
| PLP | `/collections/adirondack-chairs` | CAPTURED `plp-mobile.png` | CAPTURED `plp-tablet.png` | CAPTURED `plp-desktop.png` |
| PDP | `/products/nautical-3-piece-curveback-adirondack-set-pws419-1` | CAPTURED `pdp-mobile.png` | CAPTURED `pdp-tablet.png` | CAPTURED `pdp-desktop.png` |
| Content/marketing | `/pages/sustainability` | CAPTURED `content-mobile.png` | CAPTURED `content-tablet.png` | CAPTURED `content-desktop.png` |
| Search results | `/search?q=grey+chair&type=product` | CAPTURED `search-mobile.png` | CAPTURED `search-tablet.png` | CAPTURED `search-desktop.png` |
| Footer/support | footer region of `polywood.com/` | CAPTURED `footer-mobile.png` | CAPTURED `footer-tablet.png` | CAPTURED `footer-desktop.png` |

Supplemental interaction-state evidence (viewport-height captures):

| State | File | Notes |
|---|---|---|
| Desktop mega-menu open (SEATING) | `megamenu-desktop.png` | hover state, 1440×900 |
| Desktop search suggestions ("chair") | `search-overlay-desktop.png` | inline dropdown panel |
| Mobile nav drawer open | `nav-drawer-mobile.png` | full-screen drawer |
| Mobile PLP filter drawer open | `filter-drawer-mobile.png` | full-screen facet drawer |
| Newsletter popup modal (desktop, on load) | `newsletter-modal-desktop.png` | fires ~5–8 s after load |

Capture notes:
- `search?q=chair` **redirects (searchandising)** to `/collections/outdoor-chairs-and-ottoman`;
  a query that stays on the native results page (`grey chair`) was used for the search captures.
- A newsletter modal fires on first load at every viewport; it was dismissed before all
  full-page captures (evidence kept separately in `newsletter-modal-desktop.png`).
- No cell is BLOCKED; no bot-wall or region block was hit.

---

## 1. Global chrome (shared by every page type)

### 1.1 Header — section anatomy

**Desktop 1440** (see `megamenu-desktop.png`, top of any `*-desktop.png`):

```
┌────────────────────────────────────────────────────────────────────────────┐
│ UTILITY BAR (dark): announcement text (left) ─ Showrooms · Customer        │
│   Service · Commercial & Hospitality (right)                               │
├────────────────────────────────────────────────────────────────────────────┤
│ MAIN HEADER: [logo] [ rounded inline search input "Search" ]               │
│                                  [wishlist ♡] [account 👤] [cart 🛒]        │
├────────────────────────────────────────────────────────────────────────────┤
│ NAV ROW: DINING  SEATING  TABLES  PILLOWS & DECOR  PLANTERS  COLLECTIONS   │
│          NEW & FEATURED  DESIGNER SERIES        (active item underlined)   │
└────────────────────────────────────────────────────────────────────────────┘
```

**Mobile 390 / Tablet 768** (top of `homepage-mobile.png`, `homepage-tablet.png`):

```
┌──────────────────────────────────────────────┐
│ ANNOUNCEMENT BAR (dark): announcement text   │   ← utility links dropped
├──────────────────────────────────────────────┤
│ [☰] [👤]        POLYWOOD          [🔍] [🛒]  │   ← logo centered
├──────────────────────────────────────────────┤
│ [Dining][Seating][Tables][Planters][Pillows… │   ← horizontally scrollable
│  (category chip row, overflow off-canvas)    │      quick-nav chips
└──────────────────────────────────────────────┘
```

- Header is **sticky** on scroll at all three viewports (observed during scripted scrolls).
- Wishlist icon is desktop-only in the header; on mobile it moves into the nav drawer.

### 1.2 Mega-menu (desktop) — `megamenu-desktop.png`

Hover on a top-level item opens a full-width white panel below the nav row:

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [lifestyle image]  CATEGORIES              │  [promo card 1] [promo card 2]│
│  (~4:3, left)      2-column link list      │   image + label + text link  │
│                    (7+7 links)             │                              │
│                    "Shop All <Category>"   │                              │
└──────────────────────────────────────────────────────────────────────────┘
```

- Left: one lifestyle image. Middle: `CATEGORIES` eyebrow + two columns of category
  links + underlined "Shop All …" link. Right: two promo cards (image, caption, CTA link),
  separated by a vertical divider.

### 1.3 Mobile nav drawer — `nav-drawer-mobile.png`

Full-screen overlay (100 vw/vh):

```
┌──────────────────────────────────┐
│ POLYWOOD logo             [✕]    │
│ [🔍 "What can we help you find?"]│  ← search input embedded in drawer
│ Dining                     →     │
│ Seating                    →     │  ← 8 top-level rows, arrow = drill-down
│ … (6 more)                 →     │     second-level panel
├──────────────────────────────────┤
│ ♡ Wishlist                       │  ← utility section, gray band
│ 📦 Order Status                  │
└──────────────────────────────────┘
```

### 1.4 Search entry points

- **Desktop:** persistent inline search pill inside the main header. Typing opens a
  dropdown suggestion panel (`search-overlay-desktop.png`):
  `SEARCH TERMS` (left column of term completions with the query substring bolded) +
  `SEARCH RESULTS FOR "<query>"` (4-up product mini-cards: image, wishlist, name, price
  range) + top-right link `VIEW ALL <N> RESULTS FOR "<query>"`.
- **Mobile/tablet:** magnifier icon in header (opens search UI) *and* a search input at
  the top of the nav drawer.
- Some queries **redirect to curated collection pages** instead of `/search` (searchandising
  layer); the native results page exists at `/search?q=…&type=product`.

### 1.5 Newsletter popup modal — `newsletter-modal-desktop.png`

Two-pane modal fired on first visit (all viewports): lifestyle image (left) + copy,
email input, submit CTA, and a 4-icon trust strip (right). Close via top-right ✕.

### 1.6 Support/help surfaces (global)

- **No floating live-chat launcher was observed** at any viewport in these headless
  captures (no corner chat bubble on any full-page capture).
- Desktop utility bar: `Customer Service` link (top-right).
- Footer: `CUSTOMER SERVICE` link group (Help Center, Order Status, FAQs, Assembly
  Information, Shipping & Delivery, Returns, Gift Cards, Contact Us) + phone number
  `(855) 935-5550` with phone icon in the legal bar (`footer-desktop.png`).
- Mobile: same links inside footer accordions; phone number retained in legal bar.

---

## 2. Homepage

Evidence: `homepage-{mobile,tablet,desktop}.png`.

### 2.1 Section anatomy (top → bottom, desktop order)

```
 1 ┌ UTILITY/ANNOUNCEMENT BAR
 2 ├ HEADER + NAV (sticky)
 3 ├ HERO: full-bleed lifestyle photo; overlay = review-count badge
   │   ("47,000+ ★ REVIEWS"), H1 headline, subline, 1 CTA button
 4 ├ VALUE-PROP STRIP "THE POLYWOOD DIFFERENCE": label + 4–5 icon+text items
 5 ├ CATEGORY CARD SLIDER: 8 category cards (photo + label link),
   │   arrows + progress bar + "1 / 8" counter
 6 ├ VALUE-PROP ACCORDION + IMAGE: 2-col; left = 5 collapsible rows
   │   (icon + title + body + LEARN MORE), right = large detail photo
 7 ├ BEST SELLERS: heading + product carousel (ProductCards, 4 visible),
   │   arrows + progress bar
 8 ├ EDITORIAL BLOCKS ×3 (alternating image/text): headline, body, CTA;
   │   one is full-width banner, two are split image+copy
 9 ├ PRESS QUOTE ROW: 3 press logos (badge image) + pull-quotes, dots nav
10 ├ FULL-BLEED PROMO BANNER: "Designer Series" campaign image + CTA
11 ├ TESTIMONIAL CAROUSEL: 5-star image, quote, customer name, linked
   │   product; arrows + progress bar + "SEE MORE REVIEWS" CTA
12 ├ 2-UP EDITORIAL CARDS: photo + heading + body + CTA each
13 ├ COLLAB BANNER: co-brand campaign (photo, badge, copy, CTA)
14 ├ 2-UP UTILITY CARDS: brand-story card + email-capture card
   │   ("Free Outdoor Planning Guide": copy + GET THE GUIDE CTA)
15 └ FOOTER
```

### 2.2 Imagery placement

| Slot | Placement & ~ratio |
|---|---|
| Logo | Header (left desktop / centered mobile), footer not repeated on desktop columns; wordmark image |
| Hero | Full-bleed lifestyle photo; desktop ~21:9 crop of viewport width; mobile crops to ~3:4 portrait with same art |
| Category cards | Lifestyle photo per card, ~4:3–1:1; 5–6 visible desktop, ~1.5 visible mobile (peek) |
| Product carousel thumbs | Studio shots on white, **1:1 square** |
| Editorial/press/banner | Lifestyle photography, full-bleed or half-width; banners ~21:9, split blocks ~4:3 |
| Swatch chips | Small solid-color squares under each product image |

### 2.3 Navigation systems on this page

In-page nav is carousel-based (arrows + progress bar + counter on sections 5, 7, 9, 11).
No in-page anchor menu. All section CTAs deep-link to PLPs/campaign pages.

### 2.4 Responsive deltas

| Section | Mobile 390 | Tablet 768 | Desktop 1440 |
|---|---|---|---|
| Utility bar | announcement only | announcement only | announcement + 3 utility links |
| Header | hamburger + centered logo + icon row; chip quick-nav row | same as mobile | logo left, inline search pill, full nav row, mega-menu |
| Hero | portrait crop, stacked overlay | landscape, overlay left | landscape, overlay left |
| Value-prop strip | collapsible accordion rows, stacked | horizontal icon row (wraps) | single horizontal row |
| Category slider | ~1.5 cards visible, swipe | ~3 visible | ~5–6 visible + arrows |
| Best sellers | ~1.5 cards visible | 2–3 visible | 4 visible |
| Editorial blocks | stack image-over-text | 2-col where space allows | 2-col split / full-bleed |
| Press quotes | 1 quote per view, dots | 3-up | 3-up |
| 2-up cards | stacked 1-col | 2-col | 2-col |
| Footer | accordion | accordion | expanded columns |

---

## 3. Category / product-listing page (PLP)

Evidence: `plp-{mobile,tablet,desktop}.png`, `filter-drawer-mobile.png`.

### 3.1 Section anatomy

```
 1 ┌ HEADER (sticky)
 2 ├ PLP HERO: full-bleed lifestyle photo; desktop/tablet = white title card
   │   overlaid left (H1 + intro paragraph) + "SHOP THE LOOK" pill button;
   │   mobile = photo, then H1 + intro stacked below the image
 3 ├ FEATURED COLLECTIONS: heading + collection pill buttons (3) +
   │   featured-product carousel (ProductCards) with progress bar/arrows
 4 ├ FILTER/SORT BAR (toolbar): [Filter/Close Filter toggle] · Popular
   │   Filters dropdowns (e.g. facet quick-selects) · Quick Ship toggle ·
   │   item count ("241 Items") · [Sort ▾] (right-aligned)
 5 ├ PRODUCT GRID: ProductCards (wishlist ♡, badge overlay, 1:1 image,
   │   swatch row + “+N”, name link, ★ rating + count, price range,
   │   set-composition subtext when applicable)
   │   … with FILTER SIDEBAR left of grid when the toggle is open (desktop)
 6 ├ PAGINATION: numbered pages + next arrow
 7 ├ SEO/EDITORIAL TAIL (long-form, category-specific):
   │   value-prop accordion + image · press-badge quote · color story 3-up ·
   │   feature 3-up · "Why…" split block · FAQ accordion · type/material
   │   card grids · buying-guide banner CTA
 8 └ FOOTER
```

### 3.2 Filters & sort mechanics

- **Desktop:** `Filter` toggle opens an **inline left sidebar** (pushes grid from 4-col
  to 3-col). Facet groups as accordions: QUICK SHIP (toggle), PRICE, LUMBER COLOR,
  LUMBER FINISH, FURNITURE STYLE, SEAT CAPACITY, COLLECTION, MATERIALS. Sort is a
  dropdown at the toolbar's right edge.
- **Mobile/tablet:** `Filter` opens a **full-screen drawer** (`filter-drawer-mobile.png`)
  with the same accordion facets + sticky bottom action row `APPLY (241)` / `CLEAR ALL`.
- Toolbar keeps: Filter toggle, item count, Sort dropdown on all viewports; "Popular
  Filters" quick dropdowns are desktop/tablet-only.
- **Pagination:** numbered page links (no infinite scroll observed).

### 3.3 Grid density

| Viewport | Columns |
|---|---|
| Mobile 390 | 2 |
| Tablet 768 | 2 |
| Desktop 1440 | 4 (3 while filter sidebar open) |

### 3.4 Imagery

Product thumbnails: 1:1 studio-on-white; some cards carry a circular press badge
overlay (top-left) and wishlist heart (top-right). PLP hero: full-bleed lifestyle
photo (~21:9 desktop, ~4:3 mobile). SEO tail mixes lifestyle 3-ups and card grids.

---

## 4. Product detail page (PDP)

Evidence: `pdp-{mobile,tablet,desktop}.png`.

### 4.1 Section anatomy (desktop)

```
 1 ┌ HEADER (sticky)
 2 ├ BREADCRUMBS: Home › <Category> › <Product>
 3 ├ MAIN 2-COL:
   │  LEFT  = GALLERY: vertical thumbnail rail (~8–10 thumbs incl. video) +
   │          main 1:1 stage + zoom icon + prev/next arrows
   │  RIGHT = BUY BOX (ordered):
   │          H1 title + wishlist ♡ · ★ rating + review count · price · SKU
   │          "POLYWOOD COLOR: <name>" + "See details" link
   │          VARIANT GROUPS ×3 (material families): family name ⓘ + blurb +
   │            swatch tiles (color chip + per-variant price)
   │          "SHIPS IN: …" + shipping-policy expandable + delivery upsell
   │          price recap · quantity stepper (− 1 +) · ADD TO CART (full-width)
   │          TRUST BADGE ROW ×4 (icon + label)
 4 ├ ACCORDION STACK: PRODUCT DETAILS (open) · ADD-ONS (open; mini cross-sell
   │   carousel with CUSTOMIZE buttons) · DIMENSIONS & ASSEMBLY · INCLUDED IN
   │   THIS SET · OUR MATERIALS & CARE · SHIPPING & RETURNS
 5 ├ FEATURE CAROUSEL: full-bleed lifestyle slides with caption overlay
 6 ├ VALUE-PROP ACCORDION + IMAGE (same block as homepage §2.1-6)
 7 ├ CROSS-SELL TAB BAR: Accessories | More From This Collection |
   │   Products You Recently Viewed | You Might Also Like → ProductCard carousel
 8 ├ COLLECTION BANNER: split image + "The <X> Collection" copy + CTA
 9 ├ TRUST STRIP: warranty / free-returns icons + reassurance copy
10 ├ REVIEWS & QUESTIONS (tabs):
   │   ratings summary (avg ★ + distribution bars) + WRITE A REVIEW button
   │   customer photo gallery carousel · topic filter chips · sort dropdown
   │   review list (avatar, verified badge, ★, title, body, photos, helpful
   │   votes) · numbered pagination
11 └ FOOTER
```

### 4.2 Mobile/tablet ordering delta

Mobile (`pdp-mobile.png`) reflows the buy box **above** the gallery: breadcrumbs →
title + ♡ → ★ count → price + SKU → gallery (single 1:1 stage, progress bar +
"1 / 10" counter + arrows; thumbnail rail hidden) → color label bar → variant
groups (swatch-tile grid, 5 per row) → shipping → qty + ADD TO CART → accordions →
same tail sections stacked 1-col. Tablet (`pdp-tablet.png`) uses the same stacked
order as mobile at 768.

### 4.3 Imagery

- Gallery: **1:1 stage**, studio + lifestyle mix + video thumb; desktop thumbnail
  rail vertical-left.
- Variant swatches: solid color tiles with price captions, grouped by material family.
- Cross-sell/add-on thumbs: 1:1 studio.
- Feature carousel + collection banner: full-bleed lifestyle (~21:9 desktop).

### 4.4 Dynamic behaviors observed

Accordions (first two open by default), tabbed cross-sell, tabbed reviews block,
carousels with arrows + progress bars, zoom control on gallery. No sticky
add-to-cart bar was observed in the captured states.

---

## 5. Content / marketing page (Sustainability)

Evidence: `content-{mobile,tablet,desktop}.png`.

### 5.1 Section anatomy

```
 1 ┌ HEADER (sticky)
 2 ├ CONTENT HERO: full-bleed photo/video still; centered overlay =
   │   eyebrow ("SUSTAINABILITY AT POLYWOOD"), H1, intro, CTA button
 3 ├ ICON PILLARS: eyebrow + H2 + 3 icon columns (icon, H3, body)
 4 ├ SPLIT TEXT+IMAGE: eyebrow + H2 + body (left), photo (right)
 5 ├ STEP CAROUSEL: H2 + 5 photo cards ("STEP ONE…FIVE": image, step
   │   label, body), arrows + progress bar + "1 / 5"
 6 ├ QUOTE BLOCK: portrait photo (left) + large pull-quote + attribution
 7 ├ FULL-BLEED STATEMENT BANNER: oversized display type over photo
 8 ├ PARTNERSHIP CAROUSEL: H2 + intro + 4 cards (logo/photo, H3, body,
   │   optional LEARN MORE), arrows + counter
 9 ├ FEATURE STORY: eyebrow + H2 + intro; split photo + copy + CTA
10 ├ FORM BLOCK: H3 + inputs (first/last name 2-col, email, subject,
   │   textarea), consent checkbox + privacy link, SUBMIT button
11 └ FOOTER
```

### 5.2 Responsive deltas

All multi-column sections stack to 1-col on mobile; icon pillars 3→1; split blocks
stack image-over-text; step/partnership carousels show ~1.2 cards on mobile vs 3–4
on desktop; form's 2-col name row stacks. Tablet is mostly the desktop arrangement
at reduced width, with carousels showing ~2 cards.

### 5.3 Notes for template

This is a **section-stack "storytelling" page**: every block is a self-contained,
reorderable section fed by content data — exactly the shape of a JSON-driven page
builder (hero, pillars, split, carousel, quote, banner, form…).

---

## 6. Search experience

Evidence: `search-{mobile,tablet,desktop}.png`, `search-overlay-desktop.png`, §1.4.

### 6.1 Results page anatomy (`/search?q=…`)

```
 1 ┌ HEADER (sticky)
 2 ├ RESULT-TYPE TABS: PRODUCTS (940) | CONTENT (74)     ← underline = active
 3 ├ H1: Search results for “<query>”
 4 ├ FILTER/SORT BAR: [Filter toggle] · Quick Ship toggle · item count ·
   │   [Sort ▾]  (same toolbar pattern as PLP)
 5 ├ RESULT GRID: ProductCards, filter sidebar available (facets: MATERIALS,
   │   HEIGHT, QUICK SHIP, PRODUCT CATEGORY, PRICE, LUMBER COLOR, OVERALL SIT…)
 6 ├ (page tail reuses global promo/footer chrome)
 7 └ FOOTER
```

- Grid: desktop 3-col with sidebar open; mobile 2-col; tablet 2-col.
- Search results reuse the **entire PLP toolbar/grid/filter system** — same components.
- Content tab indicates a second, article-type result list (not captured beyond tab).

### 6.2 Suggestion layer (desktop)

Typing in the header pill opens the dropdown panel described in §1.4: term
completions (left) + 4 product mini-cards + "VIEW ALL N RESULTS" link.

---

## 7. Footer + support/contact surfaces

Evidence: `footer-{mobile,tablet,desktop}.png`.

### 7.1 Desktop anatomy (expanded columns)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ ABOUT US    CUSTOMER SERVICE   RESOURCES        INSPIRATION │ SHOWROOMS │
│ Our Story   Help Center        Our Materials    Buying Guide│ Find the  │
│ Showrooms   Order Status       Care & Maint.    Featured    │  Nearest… │
│ Intl. Show. FAQs               Warranty         Projects    │ Intl.     │
│ Sustainab.  Assembly Info      Catalog          Blog        │  Showrooms│
│ Careers     Shipping & Deliv.  Corporate Giving Planning    │           │
│ Press       Returns            Designer Program  Tools      │           │
│ Roxboro, NC Gift Cards         Retail Program   Order       │           │
│             Contact Us         Commercial & Hosp.  Samples  │           │
│                                Prop 65 · A11y · Coverage    │           │
│ SISTER BRANDS: Trex® Outdoor Furniture                      │           │
├─────────────────────────────────────────────────────────────────────────┤
│                    [f] [◎] [▶] [p]   (social icon row, centered)        │
│        Privacy Policy · Terms of Use · ☎ (855) 935-5550                 │
│        trademark + copyright + shipping-disclaimer line                 │
└─────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Mobile/tablet anatomy (accordion)

Five link groups collapse to **accordion rows with + toggles** (ABOUT US, CUSTOMER
SERVICE, RESOURCES, INSPIRATION, SISTER BRANDS); SHOWROOMS stays a static block with
its two links; then centered social icons, legal links + phone, copyright block.
**Tablet 768 uses the accordion (mobile) treatment, not columns.**

### 7.3 Link taxonomy (for template modeling)

`about[]`, `customerService[]`, `resources[]`, `inspiration[]`, `sisterBrands[]`,
`showrooms[]`, `social[]` (4 networks), `legal[]` (2 links), `phone`, `legalText`.

### 7.4 Support/contact placement summary

| Surface | Mobile | Tablet | Desktop |
|---|---|---|---|
| Live chat bubble | not observed | not observed | not observed |
| Customer Service link | footer accordion | footer accordion | utility bar + footer column |
| FAQs / Help Center / Contact Us | footer accordion | footer accordion | footer column |
| Warranty | footer accordion (Resources) | same | footer column |
| Phone number | footer legal bar | footer legal bar | footer legal bar |

---

## 8. Component inventory (deduplicated)

| # | Component | Used on | Data needs |
|---|---|---|---|
| 1 | `AnnouncementBar` | global | message text, href; (desktop) utility links[] |
| 2 | `SiteHeader` | global | logo asset, nav tree, feature flags (search/wishlist/account/cart slots) |
| 3 | `MegaMenu` | desktop header | per top-level item: category links[], image, promo cards[] (image, caption, href) |
| 4 | `NavDrawer` | mobile/tablet | nav tree, utility links[], embedded search |
| 5 | `CategoryChipRow` | mobile/tablet header | top-level categories[] |
| 6 | `SearchBar` + `SearchSuggestions` | desktop header | suggest terms[], product hits[] (name, image, price), total count |
| 7 | `HeroBanner` | home, PLP, content | image (art-directed crops), eyebrow/badge, H1, subline, CTA(s) |
| 8 | `ValuePropStrip` / `ValuePropAccordion` | home, PDP, PLP tail | items[]: icon, title, body, link |
| 9 | `CardSlider` (generic carousel shell) | home, PDP, content | slides[], arrows, progress bar, counter |
| 10 | `CategoryCard` | home slider | image, label, href |
| 11 | `ProductCard` | home, PLP, PDP cross-sell, search | image (1:1), name, href, price range, rating avg+count, swatches[] (+overflow), badge, set-composition text, wishlist state |
| 12 | `SwatchGroup` | ProductCard, PDP buy box | colors[] (chip, name, price, availability), grouping by family |
| 13 | `RatingStars` | cards, PDP, testimonials | avg, count |
| 14 | `EditorialSplit` | home, content, PDP banner | image, eyebrow, heading, body, CTA, media side |
| 15 | `PressQuoteRow` | home, PLP tail | quotes[]: outlet badge, quote text |
| 16 | `TestimonialCarousel` | home | reviews[]: stars, quote, name, product link |
| 17 | `FullBleedBanner` | home, content | image, headline, CTA |
| 18 | `EmailCaptureBlock` | home tail | heading, body, email input, CTA, consent copy |
| 19 | `NewsletterModal` | global (first visit) | image, heading, body, email field, CTA, trust icons[] |
| 20 | `Breadcrumbs` | PDP (PLP implicit) | trail[]: label, href |
| 21 | `PLPHeader` | PLP | H1, intro, hero image, optional "shop the look" |
| 22 | `FilterToolbar` | PLP, search | item count, sort options[], quick-filter facets[], quick-ship flag |
| 23 | `FilterSidebar` / `FilterDrawer` | PLP, search | facet groups[]: name, type (toggle/range/checkbox), options[], counts; apply/clear |
| 24 | `ProductGrid` | PLP, search | products[], column map per breakpoint |
| 25 | `Pagination` | PLP, search, reviews | page count, current |
| 26 | `ResultTabs` | search | tabs[]: label, count |
| 27 | `PDPGallery` | PDP | media[] (image/video), 1:1 stage, thumb rail (desktop), counter/progress (mobile), zoom |
| 28 | `BuyBox` | PDP | title, rating, price, SKU, variant groups[], shipping info, qty, primary CTA slot, trust badges[] |
| 29 | `AccordionSection` | PDP, PLP FAQ, footer | title, content slot, default-open flag |
| 30 | `CrossSellTabs` | PDP | tabs[] → product lists |
| 31 | `TrustBadgeRow` | PDP, modal | badges[]: icon, label |
| 32 | `FeatureCarousel` | PDP | slides[]: image, caption |
| 33 | `ReviewsSection` | PDP | summary (avg, distribution), gallery media[], topic chips[], sort, reviews[], pagination |
| 34 | `IconPillars` | content | items[]: icon, title, body |
| 35 | `StepCarousel` | content | steps[]: image, label, body |
| 36 | `QuoteBlock` | content | photo, quote, attribution |
| 37 | `FormBlock` | content | fields[], consent, submit action |
| 38 | `SiteFooter` (`FooterColumns` + `FooterAccordion`) | global | link taxonomy (§7.3), social[], phone, legal |
| 39 | `ChatWidgetSlot` | global (storeforge addition) | ChatDaddy embed config — replaces any live-chat surface |


---

## 9. storeforge mapping table

Verdicts: **FIXED-TEMPLATE** = structure baked into template · **CONFIG-SLOT** = fork
customizes via `store.config.ts` / `content/*.json` · **OUT-OF-SCOPE** (with reason) ·
**NEEDS-HUMAN-DECISION** = scope call not made here.

| Polywood element | Verdict | Notes |
|---|---|---|
| Announcement bar (message + link) | CONFIG-SLOT | text/href per fork; bar structure fixed |
| Desktop utility-bar links (Showrooms / Customer Service / Commercial) | NEEDS-HUMAN-DECISION | does the template keep a utility link row, and which links exist for a showcase store? |
| Header shell (sticky, 3-row desktop / 3-row mobile) | FIXED-TEMPLATE | logo asset + nav content are config/data |
| Logo (header, favicon) | CONFIG-SLOT | branding via store.config.ts |
| Top-level nav + category chip row | CONFIG-SLOT | driven by catalog categories (DB/config) |
| Mega-menu (links + image + promo cards) | NEEDS-HUMAN-DECISION | full mega-menu vs simple dropdown for small showcase catalogs; promo-card slots need a content source |
| Mobile nav drawer with drill-down | FIXED-TEMPLATE | content from same nav data |
| Header search (pill + suggestion panel) | NEEDS-HUMAN-DECISION | is on-site search in M-scope? (Polywood uses a search SaaS with searchandising redirects) |
| Search results page (tabs, facets, grid) | NEEDS-HUMAN-DECISION | depends on search decision above |
| Wishlist (hearts + drawer link) | NEEDS-HUMAN-DECISION | requires persistence/accounts — no auth exists in storeforge |
| Account icon/menu | OUT-OF-SCOPE | no customer auth; payments are external redirect |
| Cart icon + cart page | OUT-OF-SCOPE | no on-site cart/checkout; payments via external gateway redirect |
| Quantity stepper + ADD TO CART | OUT-OF-SCOPE | replaced by existing external-payment CTA (PayNowForm redirect) |
| Hero banner (home) | CONFIG-SLOT | image/headline/CTA via content/landing.json |
| Value-prop strip/accordion ("difference" block) | CONFIG-SLOT | icons + copy per fork |
| Category card slider | FIXED-TEMPLATE | cards generated from catalog categories; imagery per fork |
| Best-sellers product carousel | NEEDS-HUMAN-DECISION | needs a "featured/best-seller" flag or curated list in catalog data |
| Editorial split blocks / full-bleed banners | CONFIG-SLOT | section-stack content JSON |
| Press quote row | CONFIG-SLOT | quotes/badges per fork (optional section) |
| Testimonial carousel | NEEDS-HUMAN-DECISION | static config testimonials vs real review data (no review system in scope) |
| Newsletter popup modal | NEEDS-HUMAN-DECISION | requires email-marketing integration; is capture in scope? |
| Email-capture block (footer-adjacent) | NEEDS-HUMAN-DECISION | same dependency as newsletter modal |
| PLP hero + title card | FIXED-TEMPLATE | H1/intro/image from category record |
| Featured-collections chips + carousel | NEEDS-HUMAN-DECISION | needs sub-collection curation model |
| Filter toolbar (count + sort) | FIXED-TEMPLATE | sort options config; count from query |
| Facet filters (sidebar/drawer) | NEEDS-HUMAN-DECISION | current Prisma catalog has no attribute/facet model; which facets ship? |
| Quick Ship toggle | OUT-OF-SCOPE | fulfillment concept; storeforge is showcase-first with external payment, no shipping engine |
| Product grid (2/2/4 columns) | FIXED-TEMPLATE | density matrix per §3.3 |
| Pagination | FIXED-TEMPLATE | numbered, server-driven |
| PLP SEO/editorial tail | CONFIG-SLOT | optional per-category content sections |
| Breadcrumbs | FIXED-TEMPLATE | from catalog hierarchy |
| PDP gallery (rail/stage/zoom/counter) | FIXED-TEMPLATE | media[] from product record |
| Variant swatch groups w/ per-variant price | NEEDS-HUMAN-DECISION | storeforge product model currently has no variant/option system |
| "Ships in / shipping policy" block | OUT-OF-SCOPE | no fulfillment engine; delivery messaging would mislead |
| Trust badge row | CONFIG-SLOT | icon+label list per fork |
| PDP accordions (details/dimensions/materials…) | FIXED-TEMPLATE | section content from product fields |
| Add-ons cross-sell inside accordion | NEEDS-HUMAN-DECISION | needs product-relation model |
| Cross-sell tab bar + carousels | NEEDS-HUMAN-DECISION | needs relations ("accessories", "collection", "recently viewed") |
| Collection banner ("designed to go together") | CONFIG-SLOT | optional content section per product/collection |
| Reviews & Questions system (ratings, photos, Q&A, pagination) | NEEDS-HUMAN-DECISION | full review platform is a major subsystem; static alternative? |
| Content page section stack (hero/pillars/steps/quote/partners) | CONFIG-SLOT | JSON-driven page builder — same model as landing.json |
| Nomination/contact form | OUT-OF-SCOPE | in-house forms replaced by ChatDaddy contact channel |
| Live chat | OUT-OF-SCOPE (as in-house) | replaced by **ChatDaddy widget slot** (`ChatWidgetSlot`, config-driven embed) |
| Footer link taxonomy (5 groups + showrooms) | CONFIG-SLOT | groups/links arrays per fork; shell fixed |
| Footer accordion (mobile/tablet) ↔ columns (desktop) | FIXED-TEMPLATE | responsive behavior baked in |
| Social icon row | CONFIG-SLOT | networks + URLs |
| Phone number in legal bar | CONFIG-SLOT | optional contact phone |
| Legal links + copyright line | CONFIG-SLOT | text per fork |
| Sister-brands group | OUT-OF-SCOPE | Polywood-specific corporate structure; forks add via generic footer groups if needed |
| Showroom locator pages | OUT-OF-SCOPE | physical-retail feature beyond showcase scope |
| Press badge overlays on product cards (AD approved) | CONFIG-SLOT | optional badge asset per product |

**Counts:** FIXED-TEMPLATE 11 · CONFIG-SLOT 16 · OUT-OF-SCOPE 9 · NEEDS-HUMAN-DECISION 15 (51 rows).

### NEEDS-HUMAN-DECISION register (feeds the human scope gate)

1. Desktop utility-bar links — keep a utility link row? which links exist for a showcase store?
2. Mega-menu — full mega-menu vs simple dropdown; promo-card content source.
3. Header search + suggestion panel — is on-site search in scope?
4. Search results page (tabs, facets, grid) — contingent on (3).
5. Wishlist (hearts + drawer link) — requires persistence/accounts.
6. Best-sellers product carousel — featured-flag/curated-list model needed.
7. Testimonial carousel — static config testimonials vs real review data.
8. Newsletter popup modal — email-marketing integration in scope?
9. Email-capture block — same dependency as (8).
10. Featured-collections chips + carousel on PLP — sub-collection curation model.
11. Facet filters (sidebar/drawer) — no attribute/facet model in the Prisma schema today; which facets ship?
12. Variant swatch groups with per-variant pricing — no variant/option system in the product model.
13. Add-ons cross-sell inside PDP accordion — needs product-relation model.
14. Cross-sell tab bar + carousels — needs relations ("accessories", "collection", "recently viewed").
15. Reviews & Questions system — build/integrate/omit?

---

## 10. Cross-cutting dynamic-behavior summary

| Behavior | Where observed | Template implication |
|---|---|---|
| Sticky header | all pages, all viewports | fixed header slot with condensed state |
| Carousel shell (arrows + progress bar + "n / m") | home ×4, PDP ×3, content ×2, PLP ×1 | one generic `CardSlider` |
| Accordion (footer, PDP sections, value props, FAQs, facets) | global | one generic `AccordionSection` |
| Full-screen drawers (nav, filters) on mobile | header, PLP | shared drawer primitive |
| Popup modal on first visit | global | optional, config-gated |
| Searchandising redirects (query → collection) | search | only relevant if search is in scope |
| Grid density switches 2/2/4 | PLP, search | Tailwind breakpoint matrix |
| Buy box reflow (right column → above gallery) | PDP ≤768 | CSS order, single source markup |
| No back-to-top button, no infinite scroll, no sticky ATC observed | — | not part of skeleton |
