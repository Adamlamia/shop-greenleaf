# content/ — CUSTOMIZATION SURFACE

Per-fork copy, images, and marketing sections (blueprint §4.1).
Forks replace the contents of this directory freely; core code only ever
reads from here, never defines brand content elsewhere.

## Structure (M2)

```
content/
├── landing.json    Landing-page copy (hero + marketing sections).
│                   File name is set by showcase.landingContentFile in
│                   store.config.ts. Validated against the Zod schema in
│                   src/lib/content — a malformed file fails loudly at
│                   render with a readable message.
└── images/         Fork-owned images (svg/png/jpg/jpeg/webp/avif).
                    Served by the sanitized core route /api/content-images/…
                    Reference them by bare file name from landing.json
                    ("hero.svg") and from prisma/seed.ts product `images`.
```

Catalog data (names, prices, descriptions) does NOT live here — it lives in
the database and is authored per fork in `prisma/seed.ts` (blueprint §8).
