// CORE — do not edit in forks.
// Catalog card — themed via tokens only; all data flows from the DB.
import Image from "next/image";
import Link from "next/link";

import type { ProductCardData } from "@/lib/catalog";
import { storeConfig } from "@/lib/config";
import { contentImageUrl } from "@/lib/content";
import { displayPrice } from "@/lib/format";

export function ProductCard({ product }: { product: ProductCardData }) {
  const { catalogRouteLabel } = storeConfig.showcase;
  const cover = product.images[0];

  return (
    <Link
      href={`/${catalogRouteLabel}/${product.slug}`}
      className="group block overflow-hidden rounded-brand border border-border transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] bg-muted">
        {cover ? (
          // Fork images are SVG/raster files served from /content; SVGs are
          // never optimized by Next, so serve unoptimized. TODO(M4): route
          // raster photos through the optimizer with config-declared sizes.
          <Image
            src={contentImageUrl(cover)}
            alt={product.name}
            fill
            unoptimized
            className="object-cover transition-transform group-hover:scale-105"
          />
        ) : null}
      </div>
      <div className="p-brand">
        <p className="text-sm text-muted">{product.category?.name}</p>
        <h2 className="font-semibold">{product.name}</h2>
        <p className="mt-1 text-primary">{displayPrice(product)}</p>
      </div>
    </Link>
  );
}
