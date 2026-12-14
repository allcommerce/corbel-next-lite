import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  COLLECTION_MAX_PAGES,
  collectionPageCount,
  isPaginatedCollection,
} from "@/lib/collections";
import { shopConfig } from "@/lib/config";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

// Every Liquid collection template sets pagination_mode "pagination": numbered pages, not load more.
describe("numbered collection pages", () => {
  it("pages every collection by number unless its handle opts into load more", () => {
    const { loadMoreHandles } = shopConfig.collections;
    expect(isPaginatedCollection("seating")).toBe(true);
    loadMoreHandles.push("seating");
    try {
      expect(isPaginatedCollection("seating")).toBe(false);
      expect(isPaginatedCollection("tables")).toBe(true);
    } finally {
      loadMoreHandles.pop();
    }
  });

  it("counts pages of 24 within a 250-product request", () => {
    expect(COLLECTION_MAX_PAGES).toBe(10);
    expect(collectionPageCount(61)).toBe(3);
    expect(collectionPageCount(24)).toBe(1);
    expect(collectionPageCount(null)).toBe(1);
    // Past 250 products the total is unknown, but every reachable page stays linked.
    expect(collectionPageCount(null, true)).toBe(10);
    expect(collectionPageCount(1000)).toBe(10);
  });

  it("reads later pages live as the last slice of the first N pages", () => {
    const server = read("lib/collections/server.ts");
    expect(server).toContain("limit: Math.min(page, COLLECTION_MAX_PAGES) * PRODUCTS_PER_PAGE,");
    // A page past the last (or past 250 products) shows the last reachable page under its own number.
    expect(server).toContain("Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE)),");
    expect(server).toContain("page: shown,");
    expect(server).toContain("products: products.slice((shown - 1) * PRODUCTS_PER_PAGE),");
    const route = read("app/[locale]/collections/[handle]/page.tsx");
    expect(route).toContain(
      "if (page > 1) return fetchCollectionPage({ handle, locale, page, statePromise });",
    );
    expect(route).toContain("{ ...first, page: 1 }");
  });

  it("renders a numbered page as a plain grid with Liquid's pagination", () => {
    const browse = read("components/collections/browse.tsx");
    expect(browse).toContain(
      "const basePath = results.page === undefined ? null : browsePagesBasePath(results);",
    );
    expect(browse).toContain("if (results.page !== undefined && basePath !== null) {");
    expect(browse).toContain(
      "collectionPageCount(browseResultTotal(results), pageInfo.hasNextPage)",
    );
    expect(browse).toContain(
      "<CollectionsPagination basePath={basePath} page={results.page} pages={pages} />",
    );
    // Filter and sort changes dim the stale numbered grid, as the infinite grid does.
    expect(browse).toContain("<BrowsePending flushPager={searchGrid}>");
    const pending = readFileSync(
      join(process.cwd(), "components/collections/browse-pending.tsx"),
      "utf8",
    );
    expect(pending).toContain('useCollection((state) => state.status === "loading")');
    expect(pending).toContain(
      "data-[pending=true]:pointer-events-none data-[pending=true]:opacity-50",
    );
    // Liquid's count is cumulative: page 3 of 61 reads "Showing 61 of 61 products".
    expect(browse).toContain(
      "initial={((resolved.page ?? 1) - 1) * PRODUCTS_PER_PAGE + resolved.products.length}",
    );
  });
});

// Numbered pages reach 250 products a request; an uncounted collection (more than 250) loads more instead.
describe("collections past 250 products", () => {
  it("load more when Shopify gives no count", () => {
    const route = read("app/[locale]/collections/[handle]/page.tsx");
    expect(route).toContain("return first.total === undefined ? first : { ...first, page: 1 };");
  });
});
