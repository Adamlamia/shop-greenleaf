// CUSTOMIZATION SURFACE — this file is meant to be edited per fork.
// Per-shop catalog seeding (blueprint §4.1 / §8: catalog lives in the DB;
// the seed is the fork's catalog entry point). Replace the data below with
// your shop's categories and products/services.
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
/* Sample shop: "Aurora Services" — cleaning services showcase          */
/* ------------------------------------------------------------------ */

const categories = [
  { name: "Home Cleaning", slug: "home-cleaning" },
  { name: "Office Solutions", slug: "office-solutions" },
] satisfies Prisma.CategoryCreateInput[];

/** Product rows reference their category by slug; resolved to ids below. */
type SeedProduct = Omit<Prisma.ProductCreateInput, "category"> & {
  categorySlug: string;
};

const products: SeedProduct[] = [
  {
    name: "Deep Cleaning",
    slug: "deep-cleaning",
    description:
      "A top-to-bottom reset for your home: kitchens degreased, bathrooms descaled, floors machine-scrubbed and every surface hand-wiped. Ideal before festive seasons or after renovations.",
    priceMinor: 28000, // RM 280.00
    images: ["deep-cleaning.svg"],
    categorySlug: "home-cleaning",
    published: true,
  },
  {
    name: "Move-In / Move-Out Cleaning",
    slug: "move-in-out",
    description:
      "Empty-unit detailing that gets deposits back and new homes ready: cabinets inside-out, fixtures polished, walls spot-cleaned and floors finished.",
    priceMinor: 45000, // RM 450.00
    images: ["move-in-out.svg"],
    categorySlug: "home-cleaning",
    published: true,
  },
  {
    name: "Sofa & Upholstery Care",
    slug: "sofa-upholstery",
    description:
      "Hot-water extraction for sofas, mattresses and dining chairs. Removes dust mites, stains and odours — fabric-safe solutions, dry within hours.",
    priceMinor: 18000, // RM 180.00
    images: ["sofa-upholstery.svg"],
    categorySlug: "home-cleaning",
    published: true,
  },
  {
    name: "Carpet Shampoo & Care",
    slug: "carpet-care",
    description:
      "Deep shampoo and extraction for rugs and wall-to-wall carpet. Restores pile, lifts embedded dirt and leaves a neutral, fresh finish.",
    priceMinor: 22000, // RM 220.00
    images: ["carpet-care.svg"],
    categorySlug: "home-cleaning",
    published: true,
  },
  {
    name: "Office Cleaning",
    slug: "office-cleaning",
    description:
      "Recurring workspace upkeep: desks, pantries, meeting rooms and washrooms serviced on your schedule, before or after business hours.",
    priceMinor: 35000, // RM 350.00 per visit
    images: ["office-cleaning.svg"],
    categorySlug: "office-solutions",
    published: true,
  },
  {
    name: "Disinfection & Sanitization",
    slug: "sanitization",
    description:
      "Certified misting and touch-point disinfection for offices and retail spaces, with completion report for your compliance records.",
    priceMinor: 30000, // RM 300.00
    images: ["sanitization.svg"],
    categorySlug: "office-solutions",
    published: true,
  },
  {
    name: "Custom Facility Plan",
    slug: "facility-plan",
    description:
      "Tailored maintenance programme for larger facilities — site walkthrough, scope proposal and dedicated crew scheduling. Quoted per site.",
    priceMinor: 0, // price hidden — quoted per site
    images: ["facility-plan.svg"],
    categorySlug: "office-solutions",
    showcaseOnly: true, // renders "Price on request"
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
    `Seeded ${categories.length} categories and ${products.length} products (idempotent upserts).`,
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
