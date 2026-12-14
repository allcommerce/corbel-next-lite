"use client";

import { useEffect } from "react";

import {
  ProductCardContent,
  ProductCardImage,
  ProductCardImageContainer,
  ProductCardPrice,
  ProductCard as ProductCardRoot,
  ProductCardTitle,
  ProductCardVendor,
} from "@/components/product-card/components";
import { Link } from "@/components/ui/link";
import type { CommerceLocale } from "@/lib/config/types";
import { recentlyViewedPrice } from "@/lib/product";
import { recordRecentlyViewedProduct, useStoredRecentlyViewedProducts } from "@/lib/product/client";
import type { RecentlyViewedProduct } from "@/lib/product/types";

import {
  RECENTLY_VIEWED_GRID_CLASS,
  RECENTLY_VIEWED_HEADING_CLASS,
  RECENTLY_VIEWED_LIMIT,
  RECENTLY_VIEWED_STACK_CLASS,
} from "./product-section-classes";

export function RecentlyViewedRecorder({ product }: { product: RecentlyViewedProduct }) {
  const { country, featuredImage, handle, id, price, title, vendor } = product;
  useEffect(() => {
    recordRecentlyViewedProduct({ country, featuredImage, handle, id, price, title, vendor });
  }, [country, featuredImage, handle, id, price, title, vendor]);
  return null;
}

// Browser storage only exists after hydration, so the section appears once mounted and never in the static shell.
export function RecentlyViewedSection({
  country,
  currentHandle,
}: {
  country: CommerceLocale["country"];
  currentHandle: string;
}) {
  const products = useStoredRecentlyViewedProducts()
    .filter((item) => item.handle !== currentHandle)
    .slice(0, RECENTLY_VIEWED_LIMIT);
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed" className={RECENTLY_VIEWED_STACK_CLASS}>
      <h2 className={RECENTLY_VIEWED_HEADING_CLASS} id="recently-viewed">
        Recently viewed
      </h2>
      <ul className={RECENTLY_VIEWED_GRID_CLASS}>
        {products.map((product) => {
          const price = recentlyViewedPrice(product, country);
          return (
            <li key={product.id}>
              <ProductCardRoot>
                <ProductCardImageContainer>
                  <ProductCardImage
                    alt={product.featuredImage?.altText || product.title}
                    height={product.featuredImage?.height}
                    src={product.featuredImage?.url}
                    width={product.featuredImage?.width}
                  />
                  <ProductCardContent>
                    {product.vendor ? (
                      <ProductCardVendor>{product.vendor}</ProductCardVendor>
                    ) : null}
                    <ProductCardTitle>
                      <Link
                        className="after:absolute after:inset-0"
                        href={`/products/${product.handle}`}
                      >
                        {product.title}
                      </Link>
                    </ProductCardTitle>
                    {price ? (
                      <ProductCardPrice amount={price.amount} currencyCode={price.currencyCode} />
                    ) : null}
                  </ProductCardContent>
                </ProductCardImageContainer>
              </ProductCardRoot>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
