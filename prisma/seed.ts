// CUSTOMIZATION SURFACE — GreenLeaf Landscaping fork catalog.
// Per-shop catalog seeding (blueprint §4.1 / §8: catalog lives in the DB;
// the seed is the fork's catalog entry point).
//
// Conventions:
//   • Idempotent — upserts keyed on slug, safe to re-run anytime.
//   • Prices in the smallest currency unit (sen for MYR): RM 250.00 → 25000.
//   • `images` entries are file names inside content/images/ (served by the
//     core content-image route). Drop your files there and reference them.
//   • Slugs must be lowercase-kebab and never the single letter "c" (that
//     path segment is reserved by the category-filter route).
//   • `showcaseOnly: true` hides the price and renders "Price on request".
//
// Run with: npm run db:seed  (also runs automatically after `migrate dev`/`migrate reset`)
import { PrismaClient, type Prisma } from "@prisma/client";

// CORE guard — keep this import even when replacing the data below. It
// rejects reserved/malformed slugs loudly before anything touches the DB
// (a DB CHECK constraint backs it up for writes that bypass the seed).
import { productSlugSchema } from "../src/lib/catalog/slugs";

const prisma = new PrismaClient();

/* ------------------------------------------------------------------ */
/* GreenLeaf Landscaping — landscaping & garden design services        */
/* ------------------------------------------------------------------ */

const categories = [
  { name: "Garden Design", slug: "garden-design" },
  { name: "Lawn Care", slug: "lawn-care" },
  { name: "Hardscaping", slug: "hardscaping" },
] satisfies Prisma.CategoryCreateInput[];

/** Product rows reference their category by slug; resolved to ids below. */
type SeedProduct = Omit<Prisma.ProductCreateInput, "category"> & {
  categorySlug: string;
};

const products: SeedProduct[] = [
  // ── Garden Design ──────────────────────────────────────────────
  {
    name: "Full Garden Design",
    slug: "full-garden-design",
    description:
      "Complete landscape design with 3D renderings, plant selection, and installation plan. Includes one revision cycle and on-site supervision during planting.",
    priceMinor: 350000, // RM 3,500.00
    images: ["garden-design.svg"],
    categorySlug: "garden-design",
    showcaseOnly: true, // quoted per project
    published: true,
  },
  {
    name: "Garden Consultation",
    slug: "garden-consultation",
    description:
      "On-site assessment and design recommendations. Perfect for DIY gardeners who need professional guidance on layout, soil, and plant selection.",
    priceMinor: 25000, // RM 250.00
    images: ["garden-design.svg"],
    categorySlug: "garden-design",
    published: true,
  },
  {
    name: "Planting Plan",
    slug: "planting-plan",
    description:
      "Seasonal planting design with species selection, layout, and care instructions. Tailored to your climate zone and light conditions.",
    priceMinor: 18000, // RM 180.00
    images: ["garden-design.svg"],
    categorySlug: "garden-design",
    showcaseOnly: true,
    published: true,
  },
  // ── Lawn Care ──────────────────────────────────────────────────
  {
    name: "Monthly Lawn Maintenance",
    slug: "monthly-lawn-maintenance",
    description:
      "Weekly mowing, edging, and blowing. Includes seasonal fertilization schedule and weed spot-treatment. Minimum 3-month plan.",
    priceMinor: 35000, // RM 350.00/month
    images: ["lawn-care.svg"],
    categorySlug: "lawn-care",
    published: true,
  },
  {
    name: "Lawn Restoration",
    slug: "lawn-restoration",
    description:
      "Overseeding, core aeration, top-dressing, and treatment for damaged or thin lawns. Full assessment and 6-week follow-up included.",
    priceMinor: 120000, // RM 1,200.00
    images: ["lawn-care.svg"],
    categorySlug: "lawn-care",
    showcaseOnly: true,
    published: true,
  },
  {
    name: "Weed Treatment",
    slug: "weed-treatment",
    description:
      "Targeted weed control application for lawns and garden beds. Safe for pets and children once dry. Results visible within 2 weeks.",
    priceMinor: 18000, // RM 180.00
    images: ["lawn-care.svg"],
    categorySlug: "lawn-care",
    published: true,
  },
  // ── Hardscaping ────────────────────────────────────────────────
  {
    name: "Patio Installation",
    slug: "patio-installation",
    description:
      "Custom patio design and construction. Choice of natural stone, concrete paver, or brick finish. Includes drainage planning and base preparation.",
    priceMinor: 850000, // RM 8,500.00 starting
    images: ["outdoor-living.svg"],
    categorySlug: "hardscaping",
    showcaseOnly: true, // quoted per project
    published: true,
  },
  {
    name: "Walkway & Pathways",
    slug: "walkway-pathways",
    description:
      "Garden paths and walkways that connect your outdoor spaces. Stepping stone, gravel, or paved options with edging and lighting add-ons.",
    priceMinor: 350000, // RM 3,500.00 starting
    images: ["outdoor-living.svg"],
    categorySlug: "hardscaping",
    showcaseOnly: true,
    published: true,
  },
  {
    name: "Pergola Construction",
    slug: "pergola-construction",
    description:
      "Custom pergola design and build. Treated wood or low-maintenance vinyl options. Designed to complement your home's architecture.",
    priceMinor: 1200000, // RM 12,000.00 starting
    images: ["outdoor-living.svg"],
    categorySlug: "hardscaping",
    showcaseOnly: true,
    published: true,
  },
];

async function main(): Promise<void> {
  // Slug contract first — fail loudly before any write happens.
  for (const product of products) {
    const slugCheck = productSlugSchema.safeParse(product.slug);
    if (!slugCheck.success) {
      throw new Error(
        `Seed data error in product "${product.name}": ${slugCheck.error.issues[0]?.message}`,
      );
    }
  }

  // Categories first — products connect to them by slug.
  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name },
      create: category,
    });
    categoryIds.set(row.slug, row.id);
  }

  for (const { categorySlug, ...product } of products) {
    const categoryId = categoryIds.get(categorySlug);
    if (!categoryId) {
      throw new Error(
        `Seed data error: product "${product.slug}" references unknown category "${categorySlug}".`,
      );
    }
    const data = { ...product, category: { connect: { id: categoryId } } };
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: data,
      create: data,
    });
  }

  console.log(
    `Seeded ${categories.length} categories and ${products.length} products for GreenLeaf Landscaping (idempotent upserts).`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
