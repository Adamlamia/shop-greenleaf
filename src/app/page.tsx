// CORE — do not edit in forks.
// Landing page — hero + marketing sections from /content (Zod-validated),
// featured products from the DB. All copy and imagery flow from the
// customization surface; nothing brand-specific lives here.
import Image from "next/image";
import Link from "next/link";

import { CatalogUnavailable } from "@/components/CatalogUnavailable";
import { ProductCard } from "@/components/ProductCard";
import { CatalogUnavailableError, getFeaturedProducts, type ProductCardData } from "@/lib/catalog";
import { storeConfig } from "@/lib/config";
import { contentImageUrl, getLandingContent } from "@/lib/content";

// ISR: catalog and content change via seed/redeploys, not real-time edits —
// 300s keeps pages fresh within minutes at near-zero DB load (blueprint §3:
// "ISR ideal for product pages").
export const revalidate = 300;

export default async function HomePage() {
  const content = await getLandingContent();
  const { catalogRouteLabel, featuredCount } = storeConfig.showcase;

  // DB-unavailable degrades gracefully: hero + sections still render.
  let featured: ProductCardData[] | null;
  try {
    featured = await getFeaturedProducts(featuredCount);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    featured = null;
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-brand p-brand">
      {/* Hero — copy from content/landing.json */}
      <section className="flex flex-col items-center gap-brand rounded-brand bg-primary p-brand py-16 text-center text-primary-foreground">
        <h1 className="text-4xl font-bold sm:text-5xl">{content.hero.title}</h1>
        <p className="max-w-prose text-lg opacity-90">{content.hero.subtitle}</p>
        <Link
          href={`/${catalogRouteLabel}`}
          className="rounded-brand bg-primary-foreground px-6 py-3 font-semibold text-primary transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {content.hero.ctaLabel}
        </Link>
        {content.hero.image ? (
          <div className="relative mt-4 aspect-[2/1] w-full max-w-3xl overflow-hidden rounded-brand">
            <Image
              src={contentImageUrl(content.hero.image)}
              alt=""
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        ) : null}
      </section>

      {/* Marketing sections — from content/landing.json */}
      {content.sections.map((section) => (
        <section key={section.heading} className="rounded-brand border border-border p-brand">
          <h2 className="text-2xl font-semibold text-primary">{section.heading}</h2>
          <p className="mt-2 max-w-prose text-foreground">{section.body}</p>
        </section>
      ))}

      {/* Featured catalog items — from the DB */}
      <section className="flex flex-col gap-brand">
        <h2 className="text-2xl font-semibold">Featured</h2>
        {featured === null ? (
          <CatalogUnavailable />
        ) : featured.length === 0 ? (
          <p className="text-muted">Nothing featured yet — check back soon.</p>
        ) : (
          <div className="grid grid-cols-1 gap-brand sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
