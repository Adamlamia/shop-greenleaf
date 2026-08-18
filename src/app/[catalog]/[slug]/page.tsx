// CORE — do not edit in forks.
// Product/service detail — gallery, description, locale/currency-formatted
// price. Unknown slug → notFound() (clean 404, no error leak).
//
// NOTE: the static "c" segment (category filter route) takes precedence
// over this [slug] route, so a product slugged exactly "c" would be
// shadowed — the seed convention is multi-word slugs, which avoids this.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatalogUnavailable } from "@/components/CatalogUnavailable";
import {
  CatalogUnavailableError,
  getProductBySlug,
  getProductSlugs,
  type ProductDetailData,
} from "@/lib/catalog";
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
    return (
      <main className="mx-auto max-w-4xl p-brand">
        <CatalogUnavailable />
      </main>
    );
  }
  if (!product) notFound();

  const [cover, ...rest] = product.images;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-brand p-brand">
      <Link href={`/${catalog}`} className="text-sm text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        ← Back to all {catalog}
      </Link>

      {/* Gallery */}
      {cover ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-brand bg-muted">
          <Image
            src={contentImageUrl(cover)}
            alt={product.name}
            fill
            unoptimized
            className="object-cover"
          />
        </div>
      ) : null}
      {rest.length > 0 ? (
        <div className="grid grid-cols-3 gap-brand sm:grid-cols-4">
          {rest.map((image) => (
            <div key={image} className="relative aspect-square overflow-hidden rounded-brand bg-muted">
              <Image
                src={contentImageUrl(image)}
                alt=""
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        {product.category ? (
          <p className="text-sm text-muted">{product.category.name}</p>
        ) : null}
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-2xl font-semibold text-primary">{displayPrice(product)}</p>
        <p className="mt-2 max-w-prose whitespace-pre-line text-foreground">
          {product.description}
        </p>
      </div>

      {/* Pay Now (M3) — explicit feature opt-in + payable item + complete
          payment config; otherwise no payment UI renders at all.
          TODO(M4): inquiry form for showcase-only items. */}
      {isPayNowAvailable(product) ? (
        <PayNowForm
          action={createOrderAction.bind(null, product.slug)}
          priceLabel={displayPrice(product)}
        />
      ) : null}
    </main>
  );
}
