import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchSearchIndexProducts = vi.fn();
const fetchSearchFacets = vi.fn();
const fetchSearchContent = vi.fn();

vi.mock("@/lib/shopify/operations/products/server", () => ({
  fetchSearchFacets: (...args: unknown[]) => fetchSearchFacets(...args),
  fetchSearchIndexProducts: (...args: unknown[]) => fetchSearchIndexProducts(...args),
}));
vi.mock("@/lib/shopify/operations/search/server", () => ({
  fetchSearchContent: (...args: unknown[]) => fetchSearchContent(...args),
}));

const { fetchSearchAllPage } = await import("@/lib/search/server");
const { SEARCH_ALL_MAX_PAGES } = await import("@/lib/search");

const PRODUCT_TOTAL = 600;
const CONTENT_TOTAL = 40;
const locale = { country: "VN", language: "EN" } as const;

// A Storefront search with 600 products and 40 pages/articles; each call returns `limit` results from the start.
// A search over every type returns, as Shopify does, only two of the 40 pages/articles: c3 and c7.
beforeEach(() => {
  fetchSearchFacets.mockReset().mockResolvedValue({ facets: {}, total: PRODUCT_TOTAL });
  fetchSearchIndexProducts.mockReset().mockImplementation(({ limit }: { limit: number }) =>
    Promise.resolve({
      pageInfo: { endCursor: "cursor", hasNextPage: limit < PRODUCT_TOTAL },
      products: Array.from({ length: Math.min(limit, PRODUCT_TOTAL) }, (_, index) => ({
        id: `p${index}`,
      })),
    }),
  );
  fetchSearchContent
    .mockReset()
    .mockImplementation(({ first, withProducts }: { first: number; withProducts?: boolean }) =>
      withProducts
        ? Promise.resolve({
            nextCursor: "cursor",
            results: [
              { id: "c3", type: "page" },
              { id: "c7", type: "article" },
            ],
            total: PRODUCT_TOTAL + 2,
          })
        : Promise.resolve({
            nextCursor: first < CONTENT_TOTAL ? "cursor" : null,
            results: Array.from({ length: Math.min(first, CONTENT_TOTAL) }, (_, index) => ({
              id: `c${index}`,
              type: "page",
            })),
            total: CONTENT_TOTAL,
          }),
    );
});

describe("All tab fetch", () => {
  it("serves its deepest page with one request per list and never follows a cursor", async () => {
    const result = await fetchSearchAllPage({ locale, page: SEARCH_ALL_MAX_PAGES, query: "oak" });
    expect(fetchSearchIndexProducts).toHaveBeenCalledTimes(1);
    expect(fetchSearchContent).toHaveBeenCalledTimes(1);
    for (const [args] of [
      ...fetchSearchIndexProducts.mock.calls,
      ...fetchSearchContent.mock.calls,
    ]) {
      expect(args.cursor ?? args.after).toBeUndefined();
    }
    // Page 1 holds the two pages/articles and 22 products, so the last reachable page starts at product 214.
    expect(result.products.map(({ id }) => id)[0]).toBe(`p${(SEARCH_ALL_MAX_PAGES - 1) * 24 - 2}`);
    expect(result.products).toHaveLength(24);
    expect(result.content).toEqual([]);
  });

  // Storefront search cursors are anchored to the first request's page size; a second size returns nothing.
  it("keeps every request within one Storefront page", async () => {
    await fetchSearchAllPage({ locale, page: SEARCH_ALL_MAX_PAGES, query: "oak" });
    const [[{ limit }]] = fetchSearchIndexProducts.mock.calls;
    expect(limit).toBeLessThanOrEqual(250);
    // The All tab's pages/articles come from one first page of a search over every type.
    expect(fetchSearchContent).toHaveBeenCalledWith(
      expect.objectContaining({ first: 24, types: ["page", "article"], withProducts: true }),
    );
  });

  it("lists on page 1 the two pages/articles the mixed search returned, beside 22 products", async () => {
    const result = await fetchSearchAllPage({ locale, page: 1, query: "oak" });
    expect(result.content.map(({ id }) => id)).toEqual(["c3", "c7"]);
    expect(result.products).toHaveLength(22);
    const page2 = await fetchSearchAllPage({ locale, page: 2, query: "oak" });
    expect(page2.content).toEqual([]);
    expect(page2.products.map(({ id }) => id)[0]).toBe("p22");
  });

  it("answers a page past the last reachable one with no results and a bounded number of calls", async () => {
    const result = await fetchSearchAllPage({ locale, page: 50, query: "oak" });
    expect(fetchSearchIndexProducts.mock.calls.length).toBeLessThanOrEqual(1);
    expect(fetchSearchContent.mock.calls.length).toBeLessThanOrEqual(1);
    expect(result.products).toEqual([]);
    expect(result.content).toEqual([]);
    expect(result.pages).toBe(SEARCH_ALL_MAX_PAGES);
    // Liquid's count: every product and the two pages/articles the list holds, not all 40.
    expect(result.total).toBe(PRODUCT_TOTAL + 2);
  });
});
