import { readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchSearchIndexProducts = vi.fn();
const fetchSearchFacets = vi.fn();

vi.mock("@/lib/shopify/operations/products/server", () => ({
  fetchSearchFacets: (...args: unknown[]) => fetchSearchFacets(...args),
  fetchSearchIndexProducts: (...args: unknown[]) => fetchSearchIndexProducts(...args),
}));
vi.mock("@/lib/shopify/operations/search/server", () => ({
  fetchSearchContent: vi.fn(),
  fetchSearchFirstPageContentIds: vi.fn(),
}));

const { fetchSearchProductsPage } = await import("@/lib/search/server");
const { browsePagesBasePath, COLLECTION_MAX_PAGES, withoutPageParam } =
  await import("@/lib/collections");

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const locale = { country: "VN", language: "EN" } as const;
const FILTER = { productVendor: "Corbel" };

function mockSearch(available: number, facetTotal = available) {
  fetchSearchFacets.mockReset().mockResolvedValue({ facets: { filters: [] }, total: facetTotal });
  fetchSearchIndexProducts.mockReset().mockImplementation(({ limit }: { limit: number }) =>
    Promise.resolve({
      pageInfo: { endCursor: "cursor", hasNextPage: limit < available },
      products: Array.from({ length: Math.min(limit, available) }, (_, index) => ({
        id: `p${index}`,
      })),
    }),
  );
}

const state = (sort?: string) =>
  Promise.resolve({
    dataSearch: `filter.p.vendor=Corbel${sort ? `&sort_by=${sort}` : ""}`,
    filters: [FILTER],
    sort,
  });

beforeEach(() => mockSearch(40));

// Liquid's Products tab: `paginate search.results by 24` under the facets form.
describe("Products tab pages", () => {
  it("serves a page from one request of the first page * 24 products, filters and sort applied", async () => {
    const result = await fetchSearchProductsPage({
      locale,
      page: 2,
      query: "oak",
      statePromise: state("price-ascending"),
    });
    expect(fetchSearchIndexProducts).toHaveBeenCalledTimes(1);
    const [[args]] = fetchSearchIndexProducts.mock.calls;
    expect(args).toMatchObject({
      filters: [FILTER],
      limit: 48,
      query: "oak",
      sortKey: "price-ascending",
    });
    expect(args.cursor).toBeUndefined();
    expect(fetchSearchFacets.mock.calls[0][0]).toMatchObject({ filters: [FILTER], query: "oak" });
    expect(result.page).toBe(2);
    expect(result.products.map(({ id }) => id)).toEqual(
      Array.from({ length: 16 }, (_, index) => `p${24 + index}`),
    );
    expect(result.total).toBe(40);
    expect(result.source).toEqual({ query: "oak", type: "search" });
  });

  it("shows the last page for a page past it, and never asks for more than 250 products", async () => {
    mockSearch(1000);
    const result = await fetchSearchProductsPage({
      locale,
      page: 99,
      query: "oak",
      statePromise: state(),
    });
    const [[{ limit }]] = fetchSearchIndexProducts.mock.calls;
    expect(limit).toBe(COLLECTION_MAX_PAGES * 24);
    expect(limit).toBeLessThanOrEqual(250);
    expect(result.page).toBe(COLLECTION_MAX_PAGES);
    expect(result.products).toHaveLength(24);
    // The list filled the request, so Shopify's own count stands.
    expect(result.total).toBe(1000);

    mockSearch(30, 31);
    const short = await fetchSearchProductsPage({
      locale,
      page: 5,
      query: "oak",
      statePromise: state(),
    });
    expect(short.page).toBe(2);
    expect(short.products.map(({ id }) => id)).toEqual(
      Array.from({ length: 6 }, (_, index) => `p${24 + index}`),
    );
    // A list that ran out counted itself.
    expect(short.total).toBe(30);
  });

  it("loads more from page 1 when a search matches more than numbered pages reach (#166)", async () => {
    mockSearch(1000);
    const first = await fetchSearchProductsPage({
      locale,
      page: 1,
      query: "oak",
      statePromise: state(),
    });
    expect(first.page).toBeUndefined();
    expect(first.products).toHaveLength(24);
    expect(first.pageInfo.hasNextPage).toBe(true);

    mockSearch(240);
    const fits = await fetchSearchProductsPage({
      locale,
      page: 1,
      query: "oak",
      statePromise: state(),
    });
    expect(fits.page).toBe(1);
  });

  it("tells the search page from /collections/all browsing through search with filters", async () => {
    const { isSearchPageSource } = await import("@/lib/collections");
    expect(isSearchPageSource({ query: "oak", type: "search" })).toBe(true);
    // A filtered /collections/all keeps its collection grid and density choice.
    expect(isSearchPageSource({ type: "search" })).toBe(false);
    expect(isSearchPageSource({ collection: "seating", type: "collection" })).toBe(false);
  });

  it("links the pager to the Products tab with the filters and sort kept", () => {
    expect(
      browsePagesBasePath({
        dataSearch: "filter.p.vendor=Corbel&sort_by=price-ascending",
        source: { query: "oak & ash", type: "search" },
      }),
    ).toBe("/search?q=oak+%26+ash&type=product&filter.p.vendor=Corbel&sort_by=price-ascending");
    expect(browsePagesBasePath({ dataSearch: "", source: { query: "oak", type: "search" } })).toBe(
      "/search?q=oak&type=product",
    );
    expect(
      browsePagesBasePath({
        dataSearch: "",
        source: { collection: "seating", type: "collection" },
      }),
    ).toBe("/collections/seating");
    expect(browsePagesBasePath({ dataSearch: "", source: { type: "products" } })).toBeNull();
  });

  it("opens a new filter or sort on the first page", () => {
    expect(withoutPageParam("?q=oak&type=product&page=2&sort_by=price-ascending")).toBe(
      "?q=oak&type=product&sort_by=price-ascending",
    );
    expect(withoutPageParam("page=3")).toBe("");
    expect(withoutPageParam("?q=oak")).toBe("?q=oak");
    const provider = read("components/collections/collection-browse-provider.tsx");
    expect(provider).toContain("resetsPage = false,");
    expect(read("app/[locale]/search/page.tsx")).toMatch(/path="\/search"\s+resetsPage/);
  });
});

describe("Products tab layout", () => {
  const page = read("app/[locale]/search/page.tsx");
  const products = page.slice(page.indexOf("async function SearchProducts"));

  it("puts the filters in a sidebar beside the grid and a drawer below 990px", () => {
    expect(products).toMatch(
      /<CollectionLayout\s+filters=\{<CollectionFilters facets=\{productResults\.then/,
    );
    expect(products).toMatch(/<BrowseBodyToolbar\s+filtersInSidebar\s+gridDensity=\{false\}/);
    expect(page).toContain("? fetchSearchProductsPage({");
  });

  it("drops the density buttons from the search toolbar only", () => {
    const toolbar = read("components/collections/toolbar.tsx");
    expect(toolbar).toContain("{gridDensity && <GridDensityToggle />}");
    expect(toolbar.match(/gridDensity = true,/g)).toHaveLength(2);
  });

  it("lays the search grid out as Liquid's: 2, 3 from 750px, 4 from 990px or 3 beside the filters", () => {
    const browse = read("components/collections/browse.tsx");
    expect(read("components/collections/browse-grid.ts")).toContain(
      '"gap-x-3 min-[750px]:gap-x-5 min-[990px]:grid-cols-4 min-[990px]:in-data-filter-column:grid-cols-3"',
    );
    expect(browse).toContain("searchGrid && SEARCH_GRID_CLASS");
    // The shopper's density choice for collections never reaches the search grid, numbered or loading more (#174).
    expect(browse).toContain('data-browse-grid={searchGrid ? undefined : ""}');
    const infinite = read("components/collections/infinite-product-grid.tsx");
    expect(infinite).toContain("const searchGrid = isSearchPageSource(source);");
    expect(infinite).toContain('data-browse-grid={searchGrid ? undefined : ""}');
    expect(read("components/collections/browse-pending.tsx")).toContain(
      'flushPager ? "gap-0" : "gap-12"',
    );
  });
});
