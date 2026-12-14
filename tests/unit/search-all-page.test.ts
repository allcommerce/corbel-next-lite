import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  SEARCH_ALL_PER_PAGE,
  searchAllSlices,
  searchesProducts,
  searchPageCount,
  toSearchPage,
  truncateWords,
} from "@/lib/search";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

// Liquid's main-search with no term: the title, the field and popular searches, no product grid.
describe("search without a term", () => {
  it("searches products only for a term on a tab that lists them", () => {
    expect(searchesProducts({ query: "", tab: "all" })).toBe(false);
    expect(searchesProducts({ query: "  ", tab: "product" })).toBe(false);
    expect(searchesProducts({ query: "sofa", tab: "all" })).toBe(true);
    expect(searchesProducts({ query: "sofa", tab: "product" })).toBe(true);
    expect(searchesProducts({ query: "sofa", tab: "page" })).toBe(false);
  });

  it("skips the product search and grid when there is no term", () => {
    const page = read("app/[locale]/search/page.tsx");
    expect(page).toContain("searchesProducts(");
    expect(page).not.toMatch(/tab === "all" \|\| tab === "product"\s*\?\s*fetchSearchResults/);
  });
});

// Liquid's All tab paginates search.results by 24: every product and the two pages/articles Shopify returns with them.
describe("search All tab pages", () => {
  it("pages 24 results at a time", () => {
    expect(SEARCH_ALL_PER_PAGE).toBe(24);
    expect(searchPageCount(32)).toBe(2);
    expect(searchPageCount(24)).toBe(1);
    expect(searchPageCount(0)).toBe(0);
  });

  // The Liquid demo's "oak": 34 results, 32 products and the two pages/articles Shopify returns with products. Page 1
  // holds both and 22 products, page 2 the other 10 products.
  it("puts the two pages and articles on page 1 beside the first products", () => {
    expect(searchAllSlices({ contentCount: 2, page: 1, productTotal: 32 })).toEqual({
      content: { count: 2, start: 0 },
      products: { count: 22, start: 0 },
    });
    expect(searchAllSlices({ contentCount: 2, page: 2, productTotal: 32 })).toEqual({
      content: null,
      products: { count: 10, start: 22 },
    });
  });

  it("pages products alone when the search lists no pages or articles", () => {
    expect(searchAllSlices({ contentCount: 0, page: 2, productTotal: 60 })).toEqual({
      content: null,
      products: { count: 24, start: 24 },
    });
  });

  it("gives a page past the results nothing", () => {
    expect(searchAllSlices({ contentCount: 2, page: 3, productTotal: 32 })).toEqual({
      content: null,
      products: null,
    });
  });

  it("shows content alone when no product matches", () => {
    expect(searchAllSlices({ contentCount: 2, page: 1, productTotal: 0 })).toEqual({
      content: { count: 2, start: 0 },
      products: null,
    });
  });

  it("reads ?page= as a positive whole number, else 1", () => {
    expect(toSearchPage("2")).toBe(2);
    expect(toSearchPage(undefined)).toBe(1);
    expect(toSearchPage("0")).toBe(1);
    expect(toSearchPage("-3")).toBe(1);
    expect(toSearchPage("2.5")).toBe(1);
    expect(toSearchPage("abc")).toBe(1);
  });

  it("renders one list with a pager, not previews that link to each tab", () => {
    const page = read("app/[locale]/search/page.tsx");
    const list = read("components/search/search-content-list.tsx");
    expect(page).toContain("readSearchAllPage(");
    expect(page).toContain("<CollectionsPagination");
    expect(list).not.toContain("View all");
    expect(list).not.toContain("SEARCH_PREVIEW_COUNT");
  });

  // Liquid's `truncatewords: 24`, which keeps a page row's excerpt to one line at 1440.
  it("cuts a page row's excerpt to 24 words, as Liquid does", () => {
    const words = Array.from({ length: 30 }, (_, index) => `w${index}`);
    expect(truncateWords(words.join(" "), 24)).toBe(`${words.slice(0, 24).join(" ")}...`);
    expect(truncateWords("Bring a tape measure.", 24)).toBe("Bring a tape measure.");
    expect(truncateWords("  spaced   out  words ", 2)).toBe("spaced out...");
    expect(read("components/search/search-content-list.tsx")).toContain(
      "truncateWords(result.excerpt, PAGE_EXCERPT_WORDS)",
    );
  });
});

describe("search pager links", () => {
  it("adds the page to a path that already has a query", async () => {
    const { pageHref } = await import("@/components/collections/collections-pagination");
    expect(pageHref("/search?q=sofa", 2)).toBe("/search?q=sofa&page=2");
    expect(pageHref("/search?q=sofa", 1)).toBe("/search?q=sofa");
    expect(pageHref("/collections", 3)).toBe("/collections?page=3");
  });
});
