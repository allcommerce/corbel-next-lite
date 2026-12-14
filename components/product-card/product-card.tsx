import Image from "next/image";

import { Link } from "@/components/ui/link";
import { shopConfig } from "@/lib/config";
import { buildProductUrl, isMarkedDown, saleBadgeLabel } from "@/lib/product";
import type { ProductCard as ProductCardType, ProductCardSwatch } from "@/lib/product/types";

import {
  ProductCardContent,
  ProductCardImage,
  ProductCardImageContainer,
  ProductCardPrice,
  ProductCard as ProductCardRoot,
  ProductCardSkeleton,
  ProductCardTitle,
  ProductCardVendor,
} from "./components";

export interface ProductCardProps {
  /** Collection grids set the title in the body face with 4px sides, as Liquid's `.collection-grid` does; elsewhere the editorial card. */
  layout?: "collection" | "editorial";
  loading?: "eager" | "lazy";
  outOfStockText?: string;
  product: ProductCardType;
  showVendor?: boolean;
}

export function ProductCard({
  layout = "editorial",
  loading,
  outOfStockText,
  product,
  showVendor = true,
}: ProductCardProps) {
  const href = buildProductUrl(product.handle, product.defaultVariantSelectedOptions ?? []);
  return (
    <ProductCardRoot data-layout={layout}>
      <ProductCardImageContainer>
        <ProductCardImage
          src={product.featuredImage?.url}
          alt={product.featuredImage?.altText || product.title}
          {...productCardBadge(product)}
          height={product.featuredImage?.height}
          hoverSrc={product.hoverImage?.url}
          loading={loading}
          outOfStock={!product.availableForSale}
          outOfStockText={outOfStockText}
          width={product.featuredImage?.width}
        />
        <ProductCardContent>
          {showVendor && product.vendor ? (
            <ProductCardVendor>{product.vendor}</ProductCardVendor>
          ) : null}
          <ProductCardTitle>
            <Link href={href} className="after:absolute after:inset-0">
              {product.title}
            </Link>
          </ProductCardTitle>
          <ProductCardPrice
            amount={product.price.amount}
            currencyCode={product.price.currencyCode}
            maxAmount={product.maxPrice.amount}
            compareAtAmount={product.compareAtPrice?.amount}
            compareAtCurrencyCode={product.compareAtPrice?.currencyCode}
          />
          {product.swatches?.length ? <ProductCardSwatches swatches={product.swatches} /> : null}
        </ProductCardContent>
      </ProductCardImageContainer>
    </ProductCardRoot>
  );
}

function productCardBadge(product: ProductCardType): {
  badge?: string;
  badgeTone?: "neutral" | "sale";
  badgeUntil?: string;
} {
  if (isMarkedDown(product.price.amount, product.compareAtPrice?.amount)) {
    return {
      badge: saleBadgeLabel(
        product.price,
        product.maxPrice,
        product.compareAtPrice?.amount,
        shopConfig.theme.saleBadge,
      ),
      badgeTone: "sale",
    };
  }
  return product.newUntil ? { badge: "New", badgeUntil: product.newUntil } : {};
}

// Liquid's swatch row: one dot per value, wrapping, part of the card link rather than links of their own.
function ProductCardSwatches({ swatches }: { swatches: ProductCardSwatch[] }) {
  return (
    <div
      aria-label="Available colors"
      className="flex flex-wrap gap-[5px]"
      data-card-row="5"
      data-slot="product-card-swatches"
      role="group"
    >
      {swatches.map((swatch) => (
        <span
          aria-label={swatch.name}
          className="relative block size-3 shrink-0 overflow-hidden rounded-full border border-input"
          data-slot="product-card-swatch"
          key={`${swatch.optionName}:${swatch.name}`}
          role="img"
          style={{ backgroundColor: swatch.color }}
          title={swatch.name}
        >
          {swatch.image ? (
            <Image alt="" className="object-cover" fill sizes="100vw" src={swatch.image} />
          ) : null}
        </span>
      ))}
    </div>
  );
}

export { ProductCardSkeleton };
