import { cn } from "cn";
import { Suspense, useId } from "react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import {
  PRODUCT_SUBHEADING,
  SECTION_HEADING_TRIM,
} from "@/components/product-detail/product-section-classes";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { getProductRecommendations } from "@/lib/product/server";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

// Liquid's also-like block: the centred product subheading 64px (32px to 640px) over its grid.
const SECTION_CLASS = "grid gap-8 pt-10 pb-10 min-[641px]:gap-16";

/**
 * Liquid's `.comp-grid` under the PDP's recommendation strips: 2 columns, 4 from 1025px. Every title holds two
 * lines, every price a sale's wrapped compare-at line (its cap and a 16px row gap) and every card a swatch row, so a
 * streamed card is as tall as its placeholder and prices and swatches line up across a row.
 */
export const RECOMMENDATION_GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 min-[1025px]:grid-cols-4 [&_[data-slot=product-card-price]]:min-h-[calc(2cap+1rem)] [&_[data-slot=product-card-title]]:min-h-[calc(1lh+1cap+0.6em)] [&_[data-slot=product-card-price]]:text-sm [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:h-3 [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:content-['']";

// The placeholder's title bar takes the real title's two-line height and its price bar the reserved second line; the grid gives it the swatch row.
const SKELETON_TITLE_CLASS =
  "[&_[data-slot=product-card-content]>:nth-child(3)]:mb-[calc(1cap+1rem)] [&_[data-slot=product-card-content]>:nth-child(2)]:h-[calc(1lh+1cap)] [&_[data-slot=product-card-content]>:nth-child(2)]:text-base [&_[data-slot=product-card-content]>:nth-child(2)]:leading-[1.4]";

function RelatedHeading({ id }: { id?: string }) {
  return (
    <h2
      className={cn(
        PRODUCT_SUBHEADING,
        SECTION_HEADING_TRIM,
        "text-center leading-[1.15] text-balance",
      )}
      id={id}
    >
      You may also like
    </h2>
  );
}

function RelatedProductsSectionSkeleton({ limit }: { limit: number }) {
  return (
    <div className={SECTION_CLASS}>
      <RelatedHeading />
      <div className={RECOMMENDATION_GRID_CLASS}>
        {Array.from({ length: limit }, (_, index) => (
          <ProductCardSkeleton className={SKELETON_TITLE_CLASS} key={index} />
        ))}
      </div>
    </div>
  );
}

interface RelatedProductsSectionProps {
  handle: string;
  limit: number;
  productId: string;
}

async function Render({ handle, limit, productId }: RelatedProductsSectionProps) {
  const related = await getProductRecommendations({
    handle,
    intent: "RELATED",
    locale: await getRouteCommerceLocale(),
    productId,
  });
  if (related.length === 0) return null;
  return <RelatedProducts products={related.slice(0, limit)} />;
}

interface RelatedProductsProps {
  products: ProductCardType[];
}

function RelatedProducts({ products }: RelatedProductsProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={SECTION_CLASS}>
      <RelatedHeading id={headingId} />
      <div className={RECOMMENDATION_GRID_CLASS}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} outOfStockText="Sold out" />
        ))}
      </div>
    </section>
  );
}

export function RelatedProductsSection({ handle, limit, productId }: RelatedProductsSectionProps) {
  return (
    <Suspense fallback={<RelatedProductsSectionSkeleton limit={limit} />}>
      <Render handle={handle} limit={limit} productId={productId} />
    </Suspense>
  );
}
