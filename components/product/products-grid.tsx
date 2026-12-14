import { cn } from "cn";
import { Suspense } from "react";

import { BROWSE_GRID_GAP } from "@/components/collections/browse-grid";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import { Link } from "@/components/ui/link";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { getSearchIndexProducts } from "@/lib/product/server";

interface ProductsGridSkeletonProps {
  /** Stands in for the collection/search grid, so it follows the shopper's grid density. */
  browseGrid?: boolean;
  count: number;
  className?: string;
}

export function ProductsGridSkeleton({ browseGrid, count, className }: ProductsGridSkeletonProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 lg:grid-cols-4",
        browseGrid ? BROWSE_GRID_GAP : "gap-5",
        className,
      )}
      data-browse-grid={browseGrid || undefined}
      data-card-rows={browseGrid || undefined}
    >
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

interface ProductsGridProps {
  collectionUrl?: string;
  eagerCount?: number;
  limit: number;
  title: string;
}

export function ProductsGrid({ collectionUrl, eagerCount = 0, limit, title }: ProductsGridProps) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-medium text-2xl sm:text-3xl">{title}</h2>
        {collectionUrl && (
          <Link
            href={collectionUrl}
            className="text-sm font-medium button-type text-muted-foreground hover:text-foreground transition-colors"
          >
            View All
          </Link>
        )}
      </div>
      <Suspense fallback={<ProductsGridSkeleton count={limit} />}>
        <ProductsGridContent eagerCount={eagerCount} limit={limit} outOfStockText="Sold out" />
      </Suspense>
    </div>
  );
}

async function ProductsGridContent({
  eagerCount,
  limit,
  outOfStockText,
}: {
  eagerCount: number;
  limit: number;
  outOfStockText: string;
}) {
  // Use the search index (not the products connection) so these match the first items on /collections/all.
  const { products } = await getSearchIndexProducts({
    limit,
    locale: await getRouteCommerceLocale(),
  });
  if (products.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          loading={index < eagerCount ? "eager" : "lazy"}
          product={product}
          outOfStockText={outOfStockText}
        />
      ))}
    </div>
  );
}
