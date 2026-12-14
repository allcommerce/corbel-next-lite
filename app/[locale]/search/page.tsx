import { cn } from "cn";
import type { Metadata } from "next";
import { Suspense } from "react";

import { SearchViewedTracker } from "@/components/analytics/trackers";
import {
  BrowseBodyResults,
  BrowseBodyToolbar,
  BrowseResultsFallback,
} from "@/components/collections/browse";
import { BROWSE_GRID_GAP } from "@/components/collections/browse-grid";
import { CollectionBrowseProvider } from "@/components/collections/collection-browse-provider";
import { CollectionLayout } from "@/components/collections/collection-layout";
import { CollectionsPagination } from "@/components/collections/collections-pagination";
import { CollectionFilters } from "@/components/collections/filters";
import { ProductCard } from "@/components/product-card/product-card";
import { SearchContentList } from "@/components/search/search-content-list";
import { SearchForm, SearchTabs } from "@/components/search/search-controls";
import { PopularSearches, SearchNoResults } from "@/components/search/search-no-results";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Page } from "@/components/ui/page";
import { Sections } from "@/components/ui/sections";
import { Skeleton } from "@/components/ui/skeleton";
import { SEARCH_SORT_EXCLUDE } from "@/lib/collections";
import { readBrowseState } from "@/lib/collections/server";
import type { BrowseResults } from "@/lib/collections/types";
import { shopConfig } from "@/lib/config";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";
import { getRouteCommerceLocale } from "@/lib/params/server";
import {
  isSearchEmpty,
  searchContentTypes,
  searchesProducts,
  searchResultsCountLabel,
  searchTabHref,
  showsSearchToolbar,
  toSearchPage,
  toSearchTab,
} from "@/lib/search";
import { fetchSearchProductsPage, readSearchAllPage } from "@/lib/search/server";
import type { SearchAllPage, SearchContentPage, SearchTab } from "@/lib/search/types";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { fetchSearchContent } from "@/lib/shopify/operations/search/server";

type SearchParams = Record<string, string | string[] | undefined>;

const SEARCH_BREADCRUMBS = [
  { href: "/", label: HOME_BREADCRUMB_LABEL },
  { href: "/search", label: "Search" },
];

function getParam(searchParams: SearchParams, key: string): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

/** Liquid's search page_title; the count is the All tab's total, read once with the page. */
async function searchDocumentTitle(searchParams: SearchParams, query: string): Promise<string> {
  const request = {
    page: toSearchPage(getParam(searchParams, "page")),
    query,
    tab: toSearchTab(getParam(searchParams, "type")),
  };
  if (request.tab !== "all" || !searchesProducts(request)) return `Search: results for "${query}"`;
  try {
    const locale = await getRouteCommerceLocale();
    const { total } = await readSearchAllPage({ locale, page: request.page, query });
    return `Search: ${total} ${total === 1 ? "result" : "results"} found for "${query}"`;
  } catch {
    return `Search: results for "${query}"`;
  }
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/[locale]/search">): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const query = getParam(resolvedSearchParams, "q") ?? "";
  const hasQuery = query.length > 0;
  const title = hasQuery ? await searchDocumentTitle(resolvedSearchParams, query) : "Search";
  const description = hasQuery
    ? `Find products matching "${query}"`
    : "Search for products in our store";
  return {
    title,
    description,
    alternates: buildAlternates({
      pathname: "/search",
      searchParams: resolvedSearchParams,
    }),
    openGraph: buildOpenGraph({
      title,
      description,
      url: "/search",
      type: "website",
    }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-default.png"],
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

interface SearchRequest {
  after?: string;
  page: number;
  query: string;
  tab: SearchTab;
}

interface SearchData {
  /** The All tab's page of its single list; null on other tabs and without a term. */
  allPromise: Promise<SearchAllPage | null>;
  /** The Pages or Articles tab's results. */
  contentPromise: Promise<SearchContentPage>;
  requestPromise: Promise<SearchRequest>;
  /** The Products tab's browse results; null on other tabs and without a term. */
  resultsPromise: Promise<BrowseResults | null>;
}

const NO_CONTENT: SearchContentPage = { nextCursor: null, results: [], total: 0 };

export default function SearchPage({ searchParams }: PageProps<"/[locale]/search">) {
  // Don't await searchParams here — it would force the route fully dynamic.
  const statePromise = readBrowseState(searchParams);
  const requestPromise = searchParams.then((resolved): SearchRequest => ({
    after: getParam(resolved, "after"),
    page: toSearchPage(getParam(resolved, "page")),
    query: getParam(resolved, "q") ?? "",
    tab: toSearchTab(getParam(resolved, "type")),
  }));
  const localePromise = getRouteCommerceLocale();
  const data: SearchData = {
    allPromise: Promise.all([requestPromise, localePromise]).then(([request, locale]) =>
      request.tab === "all" && searchesProducts(request)
        ? readSearchAllPage({ locale, page: request.page, query: request.query })
        : null,
    ),
    contentPromise: Promise.all([requestPromise, localePromise]).then(([request, locale]) =>
      (request.tab === "page" || request.tab === "article") && request.query.trim()
        ? fetchSearchContent({
            after: request.after,
            locale,
            query: request.query,
            types: searchContentTypes(request.tab),
          })
        : NO_CONTENT,
    ),
    requestPromise,
    resultsPromise: Promise.all([requestPromise, localePromise]).then(([request, locale]) =>
      request.tab === "product" && searchesProducts(request)
        ? fetchSearchProductsPage({
            locale,
            page: request.page,
            query: request.query,
            statePromise,
          })
        : null,
    ),
  };
  return (
    <Page className="pt-0 pb-10 min-[750px]:pb-15 min-[990px]:pb-20">
      <Container>
        <Sections className="gap-5 min-[750px]:gap-6 min-[990px]:gap-8">
          <Suspense fallback={null}>
            <SearchAnalyticsTracker searchParamsPromise={searchParams} />
          </Suspense>
          <header className="grid gap-6">
            <Breadcrumbs items={SEARCH_BREADCRUMBS} />
            <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] font-normal tracking-[-0.01em] wrap-anywhere [text-box:trim-start_cap_alphabetic] not-supports-[text-box:trim-start_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]">
              <Suspense fallback="Search">
                <SearchTitle data={data} />
              </Suspense>
            </h1>
          </header>
          <div>
            <Suspense fallback={<SearchControlsFallback />}>
              <SearchControls requestPromise={requestPromise} />
            </Suspense>
            {/* One boundary: pages and articles below would otherwise render first and be pushed down by the grid. */}
            <Suspense
              fallback={
                <div className="grid gap-5" data-wide-grid="search">
                  {/* In the static shell: All, the default tab, titles its products and has no toolbar. */}
                  <Skeleton className="h-4 w-20" />
                  <BrowseResultsFallback />
                </div>
              }
            >
              {/* Results end flush on the page's own bottom padding, as Liquid's results zone does; no term shows none. */}
              <div className="grid gap-12 empty:hidden">
                <SearchResults data={data} statePromise={statePromise} />
              </div>
            </Suspense>
          </div>
        </Sections>
      </Container>
    </Page>
  );
}

async function SearchResults({
  data,
  statePromise,
}: {
  data: SearchData;
  statePromise: ReturnType<typeof readBrowseState>;
}) {
  const { query, tab } = await data.requestPromise;
  if (!query.trim()) {
    return tab === "page" || tab === "article" ? (
      <p className="text-muted-foreground" data-slot="search-empty">
        Enter a term to search.
      </p>
    ) : null;
  }
  if (tab === "all") return <SearchAllResults allPromise={data.allPromise} query={query} />;
  if (tab === "product") {
    return (
      <SearchProducts
        query={query}
        resultsPromise={data.resultsPromise}
        statePromise={statePromise}
      />
    );
  }
  const content = await data.contentPromise;
  if (
    isSearchEmpty({ contentCount: content.results.length, hasFilters: false, productTotal: 0, tab })
  ) {
    return <SearchNoResults popularTerms={shopConfig.search.popularTerms} />;
  }
  return (
    <SearchContentList
      moreHref={
        content.nextCursor &&
        `${searchTabHref(query, tab)}&after=${encodeURIComponent(content.nextCursor)}`
      }
      namedGroups={false}
      results={content.results}
      types={searchContentTypes(tab)}
    />
  );
}

/** Liquid's All tab: every product and the two pages/articles Shopify lists with them, paged by 24 and grouped by type. */
async function SearchAllResults({
  allPromise,
  query,
}: {
  allPromise: Promise<SearchAllPage | null>;
  query: string;
}) {
  const all = await allPromise;
  if (!all || all.total === 0) {
    return <SearchNoResults popularTerms={shopConfig.search.popularTerms} />;
  }
  const firstPageHref = searchTabHref(query, "all");
  if (all.products.length === 0 && all.content.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 py-8 text-center" data-slot="search-empty">
        <p className="text-muted-foreground">No results on this page.</p>
        <Link className="text-sm font-medium underline underline-offset-4" href={firstPageHref}>
          Back to the first page
        </Link>
      </div>
    );
  }
  return (
    <>
      {all.products.length > 0 && (
        <section className="grid gap-5" data-wide-grid="search">
          <h2 className="text-xs leading-[1.2] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Products
          </h2>
          {/* Liquid's search grid: 2, 3, then 4 columns; a shopper's collection density choice does not reach it. */}
          <div
            className={cn(
              "grid grid-cols-2 min-[750px]:grid-cols-3 min-[990px]:grid-cols-4",
              BROWSE_GRID_GAP,
              "gap-x-3 min-[750px]:gap-x-5",
            )}
          >
            {all.products.map((product, index) => (
              <ProductCard
                key={product.id}
                layout="editorial"
                loading={index < 4 ? "eager" : "lazy"}
                outOfStockText="Sold out"
                product={product}
              />
            ))}
          </div>
        </section>
      )}
      {all.content.length > 0 && (
        <SearchContentList
          moreHref={null}
          namedGroups
          results={all.content}
          types={searchContentTypes("all")}
        />
      )}
      <CollectionsPagination basePath={firstPageHref} page={all.page} pages={all.pages} />
    </>
  );
}

async function SearchProducts({
  query,
  resultsPromise,
  statePromise,
}: {
  query: string;
  resultsPromise: Promise<BrowseResults | null>;
  statePromise: ReturnType<typeof readBrowseState>;
}) {
  // Non-null on the Products tab with a term.
  const productResults = resultsPromise.then((results) => {
    if (!results) throw new Error("Product results are missing on the Products tab.");
    return results;
  });
  const hasFilters = (await statePromise).filters.length > 0;
  const { facets, total } = await productResults;
  // Filters that match nothing keep their controls over the empty grid, so they can be undone in place.
  if (isSearchEmpty({ contentCount: 0, hasFilters, productTotal: total ?? 0, tab: "product" })) {
    return <SearchNoResults popularTerms={shopConfig.search.popularTerms} />;
  }
  const grid = <BrowseBodyResults cardLayout="editorial" results={productResults} />;

  // A new term rebuilds the browse store so stale filters never carry across searches.
  return (
    <section className="grid">
      <h2 className="sr-only">Products</h2>
      <CollectionBrowseProvider
        handle={`search:${query}`}
        path="/search"
        resetsPage
        state={statePromise}
      >
        {showsSearchToolbar("product", facets) ? (
          // Liquid's facets form: Filters (phones) and Sort over the rule, the filter sidebar beside the grid from 990px.
          <div className="min-w-0" data-filter-side="start">
            {/* Over a toolbar the tabs drop their 32px gap: the controls sit 12px under the tab rule, 16px from 990px. */}
            <div className="-mt-5 min-[990px]:-mt-4">
              <BrowseBodyToolbar
                filtersInSidebar
                gridDensity={false}
                manualSortLabel="Relevance"
                // The title carries the count across every type; Liquid's search toolbar has none.
                resultCount={false}
                results={productResults}
                sortExclude={SEARCH_SORT_EXCLUDE}
              />
            </div>
            <CollectionLayout
              filters={<CollectionFilters facets={productResults.then(({ facets }) => facets)} />}
            >
              {grid}
            </CollectionLayout>
          </div>
        ) : (
          grid
        )}
      </CollectionBrowseProvider>
    </section>
  );
}

async function SearchAnalyticsTracker({
  searchParamsPromise,
}: {
  searchParamsPromise: PageProps<"/[locale]/search">["searchParams"];
}) {
  const query = getParam(await searchParamsPromise, "q");
  return <SearchViewedTracker searchTerm={query ?? ""} />;
}

/** Liquid's title: "Search" until a term is searched, then "N results for “q”". */
async function SearchTitle({ data }: { data: SearchData }) {
  const { query } = await data.requestPromise;
  if (!query) return "Search";
  // The whole title swaps at once: a node kept beside a streamed count would shift as the count's width changes.
  return (
    <Suspense fallback={<span className="invisible">{`00 results for “${query}”`}</span>}>
      <SearchTitleCount data={data} query={query} />
    </Suspense>
  );
}

async function SearchTitleCount({ data, query }: { data: SearchData; query: string }) {
  const [all, content, products] = await Promise.all([
    data.allPromise,
    data.contentPromise,
    data.resultsPromise,
  ]);
  const total = all ? all.total : content.total + (products?.total ?? 0);
  return `${searchResultsCountLabel(total)} for “${query}”`;
}

function SearchControlsFallback() {
  return (
    <div className="grid gap-8 pb-8 md:gap-10">
      {/* The field: the input plus its 1px border above and below. */}
      <Skeleton className="h-11.5 w-full max-w-160 md:h-13.5" />
      {/* The tabs: 44px links over a 1px rule. */}
      <Skeleton className="h-11.25 w-72" />
    </div>
  );
}

async function SearchControls({ requestPromise }: { requestPromise: Promise<SearchRequest> }) {
  const { query, tab } = await requestPromise;
  return (
    // Under tabs the results start a gap below their rule; under popular terms they start flush.
    <div className={cn("grid gap-8 md:gap-10", query && "pb-8")}>
      <SearchForm query={query} tab={tab} />
      {query ? (
        <SearchTabs current={tab} query={query} />
      ) : (
        <div className="pt-4">
          <PopularSearches heading="Popular searches" terms={shopConfig.search.popularTerms} />
        </div>
      )}
    </div>
  );
}
