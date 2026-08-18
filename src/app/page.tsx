// CORE — do not edit in forks.
// Landing page — maps validated landing content + catalog data into the
// HomeTemplate skeleton (M4-R3). All copy and imagery flow from the
// customization surface; nothing brand-specific lives here.
import { ProductCard } from "@/components/plp/ProductCard";
import { HomeTemplate } from "@/components/pages";
import {
  CatalogUnavailableError,
  getCategories,
  getFeaturedProducts,
  type CategorySummary,
  type ProductCardData,
} from "@/lib/catalog";
import { toProductCardProps } from "@/lib/catalog/view";
import { storeConfig } from "@/lib/config";
import { contentImageUrl, getLandingContent } from "@/lib/content";

// ISR: catalog and content change via seed/redeploys, not real-time edits —
// 300s keeps pages fresh within minutes at near-zero DB load (blueprint §3:
// "ISR ideal for product pages").
export const revalidate = 300;

export default async function HomePage() {
  const content = await getLandingContent();
  const { catalogRouteLabel, featuredCount } = storeConfig.showcase;
  const catalogHref = `/${catalogRouteLabel}`;

  // DB-unavailable degrades gracefully: hero + content sections still
  // render; HomeTemplate owns the catalog-down notice (featuredUnavailable).
  let featured: ProductCardData[] | null;
  let categories: CategorySummary[];
  try {
    [featured, categories] = await Promise.all([
      getFeaturedProducts(featuredCount),
      getCategories(),
    ]);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    featured = null;
    categories = [];
  }

  return (
    <HomeTemplate
      hero={{
        eyebrow: content.hero.eyebrow,
        title: content.hero.title,
        subtitle: content.hero.subtitle,
        cta: { label: content.hero.ctaLabel, href: catalogHref },
        image: content.hero.image
          ? { src: contentImageUrl(content.hero.image), alt: "" }
          : undefined,
      }}
      valueProps={(content.valueProps ?? []).map((prop) => ({
        icon: prop.icon ? { src: contentImageUrl(prop.icon), alt: "" } : undefined,
        title: prop.title,
        body: prop.body,
      }))}
      categories={categories.map((category) => ({
        label: category.name,
        href: `${catalogHref}/c/${category.slug}`,
      }))}
      featuredHeading="Featured"
      featuredCards={(featured ?? []).map((product) => (
        <ProductCard key={product.id} {...toProductCardProps(product)} />
      ))}
      featuredCount={featured?.length ?? 0}
      featuredUnavailable={featured === null}
      textSections={content.sections}
      editorialBlocks={(content.editorialBlocks ?? []).map((block) => ({
        image: block.image ? { src: contentImageUrl(block.image), alt: "" } : undefined,
        eyebrow: block.eyebrow,
        heading: block.heading,
        body: block.body,
        cta:
          block.ctaLabel && block.ctaHref
            ? { label: block.ctaLabel, href: block.ctaHref }
            : undefined,
        mediaSide: block.mediaSide ?? "left",
      }))}
      pressQuotes={content.pressQuotes ?? []}
      testimonials={content.testimonials ?? []}
      closingBanner={
        content.closingBanner
          ? {
              image: content.closingBanner.image
                ? { src: contentImageUrl(content.closingBanner.image), alt: "" }
                : undefined,
              headline: content.closingBanner.headline,
              cta:
                content.closingBanner.ctaLabel && content.closingBanner.ctaHref
                  ? {
                      label: content.closingBanner.ctaLabel,
                      href: content.closingBanner.ctaHref,
                    }
                  : undefined,
            }
          : undefined
      }
    />
  );
}
