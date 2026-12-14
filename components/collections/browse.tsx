import { cn } from "cn";
import { type ReactNode, Suspense } from "react";

import { ProductCard, type ProductCardProps } from "@/components/product-card/product-card";
import { ProductsGridSkeleton } from "@/components/product/products-grid";
import {
  browsePagesBasePath,
  browseResultKey,
  browseResultTotal,
  collectionPageCount,
  isSearchPageSource,
  PRODUCTS_PER_PAGE,
} from "@/lib/collections";
import type { BrowseResults, BrowseState, SortValue } from "@/lib/collections/types";
import { formatCount } from "@/lib/content";

import { BROWSE_GRID_GAP, SEARCH_GRID_CLASS } from "./browse-grid";
import { BrowsePending } from "./browse-pending";
import { BrowseShownCount, CollectionBrowseProvider } from "./collection-browse-provider";
import { CollectionsPagination } from "./collections-pagination";
import { CollectionFilters, ToolbarActiveFilters } from "./filters";
import { InfiniteProductGrid } from "./infinite-product-grid";
import { BrowseToolbar } from "./toolbar";

interface BrowseProps {
  /** Collection pages keep Liquid's collection-grid card even when filters route them through search. */
  cardLayout?: ProductCardProps["layout"];
  filteredSortExclude?: SortValue[];
  /** Names the store's own order in the sort menu; search calls it relevance. */
  manualSortLabel?: string;
  path: string;
  resultCount?: ReactNode;
  results: Promise<BrowseResults>;
  sortExclude?: SortValue[];
  state: Promise<BrowseState>;
  storeKey: string;
}

interface BrowseResultsGridProps {
  cardLayout: ProductCardProps["layout"];
  results: BrowseResults;
}

export function Browse({
  cardLayout,
  filteredSortExclude,
  manualSortLabel,
  path,
  resultCount,
  results,
  sortExclude,
  state,
  storeKey,
}: BrowseProps) {
  return (
    <CollectionBrowseProvider handle={storeKey} path={path} state={state}>
      <BrowseBody
        cardLayout={cardLayout}
        filteredSortExclude={filteredSortExclude}
        manualSortLabel={manualSortLabel}
        resultCount={resultCount}
        results={results}
        sortExclude={sortExclude}
      />
    </CollectionBrowseProvider>
  );
}

interface BrowseBodyProps {
  cardLayout?: ProductCardProps["layout"];
  filteredSortExclude?: SortValue[];
  /** The sidebar shows the filters at 990px and up, so the toolbar's drawer is for narrower screens only. */
  filtersInSidebar?: boolean;
  manualSortLabel?: string;
  resultCount?: ReactNode;
  results: Promise<BrowseResults>;
  sortExclude?: SortValue[];
}

/** The toolbar and grid, for a page that places the browse provider itself. */
export function BrowseBody({
  cardLayout,
  filteredSortExclude,
  filtersInSidebar,
  manualSortLabel,
  resultCount,
  results,
  sortExclude,
}: BrowseBodyProps) {
  return (
    <>
      <BrowseBodyToolbar
        filteredSortExclude={filteredSortExclude}
        filtersInSidebar={filtersInSidebar}
        manualSortLabel={manualSortLabel}
        resultCount={resultCount}
        results={results}
        sortExclude={sortExclude}
      />
      <BrowseBodyResults cardLayout={cardLayout} results={results} />
    </>
  );
}

type BrowseBodyToolbarProps = Omit<BrowseBodyProps, "cardLayout"> & {
  defaultSort?: SortValue;
  gridDensity?: boolean;
  /** Phones get "N products" under the toolbar, as on Liquid collection pages. */
  showShortCount?: boolean;
};

/** The toolbar alone, for a layout that spans it over the sidebar rails. */
export function BrowseBodyToolbar({
  defaultSort,
  filteredSortExclude,
  filtersInSidebar,
  gridDensity,
  manualSortLabel,
  resultCount,
  results,
  showShortCount,
  sortExclude,
}: BrowseBodyToolbarProps) {
  return (
    <BrowseToolbar
      defaultSort={defaultSort}
      filteredSortExclude={filteredSortExclude}
      filters={<CollectionFilters facets={results.then(({ facets }) => facets)} />}
      filtersInSidebar={filtersInSidebar}
      gridDensity={gridDensity}
      manualSortLabel={manualSortLabel}
      resultCount={
        resultCount ?? (
          <Suspense fallback={null}>
            <BrowseResultCount results={results} />
          </Suspense>
        )
      }
      shortCount={
        showShortCount ? (
          <Suspense fallback={null}>
            <BrowseResultTotal results={results} />
          </Suspense>
        ) : undefined
      }
      sortExclude={sortExclude}
    />
  );
}

async function BrowseResultTotal({ results }: { results: Promise<BrowseResults> }) {
  const total = browseResultTotal(await results);
  return total === null ? null : formatCount(total, "product");
}

/** The applied filters and the product grid under the toolbar. */
export function BrowseBodyResults({
  cardLayout = "collection",
  results,
}: Pick<BrowseBodyProps, "cardLayout" | "results">) {
  return (
    <>
      <ToolbarActiveFilters facets={results.then(({ facets }) => facets)} />
      <Suspense fallback={<BrowseResultsFallback />}>
        <StreamedResultsGrid cardLayout={cardLayout} results={results} />
      </Suspense>
    </>
  );
}

async function BrowseResultCount({ results }: { results: Promise<BrowseResults> }) {
  const resolved = await results;
  const total = browseResultTotal(resolved);
  if (total === null) return null;
  return (
    <BrowseShownCount
      initial={((resolved.page ?? 1) - 1) * PRODUCTS_PER_PAGE + resolved.products.length}
      resultKey={browseResultKey(resolved)}
      total={total}
    />
  );
}

export function BrowseResultsFallback() {
  return (
    <ProductsGridSkeleton
      browseGrid
      count={PRODUCTS_PER_PAGE}
      className="min-[750px]:grid-cols-3"
    />
  );
}

async function StreamedResultsGrid({
  cardLayout,
  results,
}: Pick<BrowseResultsGridProps, "cardLayout"> & Pick<BrowseBodyProps, "results">) {
  return <BrowseResultsGrid cardLayout={cardLayout} results={await results} />;
}

function BrowseResultsGrid({ cardLayout, results }: BrowseResultsGridProps) {
  const { pageInfo, products, source } = results;
  if (products.length === 0) {
    const query = source.type === "search" ? source.query : undefined;
    return (
      <div className="py-10 text-center">
        <h2 className="font-heading font-medium mb-2 text-2xl">No products found</h2>
        <p className="text-muted-foreground">
          {query ? `We couldn't find any products matching "${query}"` : "No products available"}
        </p>
      </div>
    );
  }
  const basePath = results.page === undefined ? null : browsePagesBasePath(results);
  if (results.page !== undefined && basePath !== null) {
    const searchGrid = isSearchPageSource(source);
    const pages = Math.max(
      results.page,
      collectionPageCount(browseResultTotal(results), pageInfo.hasNextPage),
    );
    return (
      <BrowsePending flushPager={searchGrid}>
        <div
          className={cn(
            "grid grid-cols-2 min-[750px]:grid-cols-3",
            BROWSE_GRID_GAP,
            searchGrid && SEARCH_GRID_CLASS,
          )}
          data-browse-grid={searchGrid ? undefined : ""}
          data-card-rows
        >
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              layout={cardLayout}
              loading={index < 5 ? "eager" : "lazy"}
              product={product}
              outOfStockText="Sold out"
            />
          ))}
        </div>
        <CollectionsPagination basePath={basePath} page={results.page} pages={pages} />
      </BrowsePending>
    );
  }
  return (
    <InfiniteProductGrid
      key={browseResultKey(results)}
      cardLayout={cardLayout}
      initialPageInfo={pageInfo}
      initialProductIds={products.map((product) => product.id)}
      resultKey={browseResultKey(results)}
      source={source}
      total={browseResultTotal(results)}
    >
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          layout={cardLayout}
          loading={index < 5 ? "eager" : "lazy"}
          product={product}
          outOfStockText="Sold out"
        />
      ))}
    </InfiniteProductGrid>
  );
}
