// CORE — do not edit in forks.
// Product/service detail — renders the ProductDetailTemplate (M4-R3) with
// the existing PayNowForm mounted in the buy-box CTA slot (feature-gated).
// Unknown slug → notFound() (clean 404, no error leak).
//
// NOTE: the static "c" segment (category filter route) takes precedence
// over this [slug] route, so a product slugged exactly "c" would be
// shadowed — the seed convention is multi-word slugs, which avoids this.
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InquiryForm } from "@/components/InquiryForm";
import { ProductCard } from "@/components/plp/ProductCard";
import { ProductDetailTemplate } from "@/components/pages";
import {
  CatalogUnavailableError,
  getProductBySlug,
  getProducts,
  getProductSlugs,
  type ProductCardData,
  type ProductDetailData,
} from "@/lib/catalog";
import { toProductCardProps } from "@/lib/catalog/view";
import { storeConfig } from "@/lib/config";
import { contentImageUrl } from "@/lib/content";
import { displayPrice } from "@/lib/format";
import { isPayNowAvailable } from "@/lib/payments";

import { createOrderAction } from "./actions";
import { PayNowForm } from "./PayNowForm";

// ISR: detail pages are the blueprint's canonical ISR case — static speed,
// catalog updates picked up within 300s without a rebuild.
export const revalidate = 300;

export async function generateStaticParams(): Promise<{ catalog: string; slug: string }[]> {
  const label = storeConfig.showcase.catalogRouteLabel;
  try {
    const slugs = await getProductSlugs();
    return slugs.map((slug) => ({ catalog: label, slug }));
  } catch {
    // DB unavailable at build — fall back to on-demand rendering (ISR).
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ catalog: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await getProductBySlug(slug);
    // Basic title only — full SEO (og:, structured data) is M4.
    return product ? { title: product.name } : {};
  } catch (error) {
    // Only the sanitized DB-unavailable signal is expected here; anything
    // else is a real bug and must surface, not vanish into empty metadata.
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return {};
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ catalog: string; slug: string }>;
}) {
  const { catalog, slug } = await params;
  if (catalog !== storeConfig.showcase.catalogRouteLabel) notFound();

  let product: ProductDetailData | null;
  try {
    product = await getProductBySlug(slug);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    // Template-owned degraded state (M4-R3).
    return <ProductDetailTemplate unavailable />;
  }
  if (!product) notFound();

  // Cross-sell rail — same-category items; a failure here never takes the
  // page down (the product itself already loaded).
  let crossSell: ProductCardData[] = [];
  if (product.category) {
    try {
      const siblings = await getProducts({ categorySlug: product.category.slug });
      crossSell = siblings.filter((item) => item.slug !== product.slug).slice(0, 8);
    } catch (error) {
      if (!(error instanceof CatalogUnavailableError)) throw error;
    }
  }

  const catalogLabel = catalog.charAt(0).toUpperCase() + catalog.slice(1);

  return (
    <ProductDetailTemplate
      breadcrumbs={{
        trail: [
          { label: catalogLabel, href: `/${catalog}` },
          ...(product.category
            ? [
                {
                  label: product.category.name,
                  href: `/${catalog}/c/${product.category.slug}`,
                },
              ]
            : []),
          { label: product.name, href: `/${catalog}/${product.slug}` },
        ],
      }}
      gallery={{
        media: product.images.map((image) => ({
          src: contentImageUrl(image),
          alt: product.name,
        })),
      }}
      buyBox={{
        title: product.name,
        priceLabel: displayPrice(product),
        summary: product.category?.name,
        swatches: [], // single-SKU catalog (adjudication row 12)
        trustBadges: [],
        /* Pay Now (M3) — explicit feature opt-in + payable item + complete
           payment config; otherwise no payment UI renders at all.
           Inquiry form (M4) — shown for showcase-only items or when Pay Now
           is unavailable, gated by features.inquiryForm. */
        ctaSlot: isPayNowAvailable(product) ? (
          <PayNowForm
            action={createOrderAction.bind(null, product.slug)}
            priceLabel={displayPrice(product)}
          />
        ) : storeConfig.features.inquiryForm ? (
          <InquiryForm productSlug={product.slug} productName={product.name} />
        ) : null,
      }}
      accordions={{
        sections: [{ title: "Details", body: product.description, defaultOpen: true }],
      }}
      crossSellHeading={product.category ? `More in ${product.category.name}` : undefined}
      crossSellCount={crossSell.length}
      crossSellCards={crossSell.map((item) => (
        <ProductCard key={item.id} {...toProductCardProps(item)} />
      ))}
    />
  );
}
