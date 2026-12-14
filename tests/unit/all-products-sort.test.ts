import { describe, expect, it } from "vitest";

import {
  browseSortValues,
  SEARCH_SORT_EXCLUDE,
  shownSortValue,
  SORT_VALUES,
} from "@/lib/collections";
import { shopConfig } from "@/lib/config";
import { toProductSort } from "@/lib/shopify/operations/products";

describe("toProductSort", () => {
  it("lists the catalog newest first by default", () => {
    expect(toProductSort(undefined)).toEqual({ reverse: true, sortKey: "CREATED_AT" });
    expect(toProductSort("manual")).toEqual({ reverse: true, sortKey: "CREATED_AT" });
  });

  it("maps every collection sort to a `products` sort key", () => {
    expect(SORT_VALUES.map(toProductSort)).toEqual([
      { reverse: true, sortKey: "CREATED_AT" },
      { reverse: true, sortKey: "CREATED_AT" },
      { reverse: false, sortKey: "BEST_SELLING" },
      { reverse: false, sortKey: "TITLE" },
      { reverse: true, sortKey: "TITLE" },
      { reverse: false, sortKey: "PRICE" },
      { reverse: true, sortKey: "PRICE" },
      { reverse: false, sortKey: "CREATED_AT" },
      { reverse: true, sortKey: "CREATED_AT" },
    ]);
  });

  it("never sends a key `products` rejects", () => {
    expect(toProductSort("relevance").sortKey).toBe("CREATED_AT");
    expect(toProductSort("collection-default").sortKey).toBe("CREATED_AT");
  });
});

describe("browseSortValues", () => {
  it("offers every collection sort on the unfiltered catalog", () => {
    expect(browseSortValues({ filteredExclude: SEARCH_SORT_EXCLUDE, isFiltered: false })).toEqual([
      ...SORT_VALUES,
    ]);
  });

  it("drops the sorts `search` cannot apply once filters are active", () => {
    expect(browseSortValues({ filteredExclude: SEARCH_SORT_EXCLUDE, isFiltered: true })).toEqual([
      "manual",
      "price-ascending",
      "price-descending",
    ]);
  });

  it("always drops the page's fixed exclusions", () => {
    expect(browseSortValues({ exclude: SEARCH_SORT_EXCLUDE, isFiltered: false })).toEqual([
      "manual",
      "price-ascending",
      "price-descending",
    ]);
  });
});

describe("shownSortValue", () => {
  it("keeps a sort the menu offers", () => {
    expect(shownSortValue("price-ascending", ["manual", "price-ascending"])).toBe(
      "price-ascending",
    );
  });

  it("falls back to the first offered sort when filters hide the current one", () => {
    expect(shownSortValue("title-ascending", ["manual", "price-ascending"])).toBe("manual");
  });
});

// Liquid's sort menu: Featured, Most relevant, Best selling, …; a collection can open on Most relevant.
describe("most relevant", () => {
  it("offers Most relevant second, as Liquid's sort_options, and keeps it out of search", async () => {
    const { SEARCH_SORT_EXCLUDE, SORT_LABELS, collectionDefaultSort } =
      await import("@/lib/collections");
    expect(SORT_VALUES.slice(0, 3)).toEqual(["manual", "relevance", "best-selling"]);
    expect(SORT_LABELS.relevance).toBe("Most relevant");
    expect(SEARCH_SORT_EXCLUDE).toContain("relevance");
    const { defaultSortBy } = shopConfig.collections;
    defaultSortBy["relevance-collection"] = "relevance";
    try {
      expect(collectionDefaultSort("relevance-collection")).toEqual({
        label: "Most relevant",
        sortExclude: ["relevance"],
      });
    } finally {
      delete defaultSortBy["relevance-collection"];
    }
  });
});
