import { describe, expect, it } from "vitest";

import {
  isSearchEmpty,
  searchContentTypes,
  searchTabHref,
  tabListsProducts,
  toSearchTab,
} from "@/lib/search";
import type { SearchTab } from "@/lib/search/types";

describe("search tabs", () => {
  it("reads ?type= and falls back to all", () => {
    expect(toSearchTab("article")).toBe("article");
    expect(toSearchTab("collection")).toBe("all");
    expect(toSearchTab(undefined)).toBe("all");
  });

  it("keeps only the term in tab links", () => {
    expect(searchTabHref("oak chair", "all")).toBe("/search?q=oak+chair");
    expect(searchTabHref("oak", "page")).toBe("/search?q=oak&type=page");
  });

  it("lists pages and articles under all, one type on its own tab, none on products", () => {
    expect(searchContentTypes("all")).toEqual(["page", "article"]);
    expect(searchContentTypes("article")).toEqual(["article"]);
    expect(searchContentTypes("product")).toEqual([]);
  });
});

describe("htmlToText", () => {
  it("keeps block text apart and decodes entities", async () => {
    const { htmlToText, summarizeText } = await import("@/lib/content");
    expect(
      summarizeText(htmlToText("<h2>Age beautifully</h2><p>Oak &amp; walnut&#39;s grain</p>")),
    ).toBe("Age beautifully Oak & walnut's grain");
  });
});

describe("htmlToText entities", () => {
  it("decodes hexadecimal numeric entities", async () => {
    const { htmlToText } = await import("@/lib/content");
    expect(htmlToText("Oak&#x27;s &#X2F; walnut")).toBe("Oak's / walnut");
  });
});

describe("htmlToText out-of-range entities", () => {
  it("keeps references past U+10FFFF as written", async () => {
    const { htmlToText } = await import("@/lib/content");
    expect(htmlToText("a &#1114112; b &#x110000; c")).toBe("a &#1114112; b &#x110000; c");
  });
});

describe("isSearchEmpty", () => {
  const empty = (tab: SearchTab, contentCount: number, productTotal: number, hasFilters = false) =>
    isSearchEmpty({ contentCount, hasFilters, productTotal, tab });

  it("is empty only when the tab has nothing to list", () => {
    expect(empty("all", 0, 0)).toBe(true);
    expect(empty("all", 0, 3)).toBe(false);
    expect(empty("all", 2, 0)).toBe(false);
    expect(empty("product", 0, 0)).toBe(true);
    expect(empty("product", 0, 1)).toBe(false);
  });

  it("ignores products on the pages and articles tabs", () => {
    expect(empty("page", 0, 9)).toBe(true);
    expect(empty("article", 1, 0)).toBe(false);
  });

  it("keeps the grid and its filter controls when filters empty it", () => {
    expect(empty("product", 0, 0, true)).toBe(false);
    expect(empty("all", 0, 0, true)).toBe(false);
    expect(empty("page", 0, 0, true)).toBe(true);
  });
});

describe("tabListsProducts", () => {
  it("is true only for the tabs with the product grid", () => {
    expect(tabListsProducts("all")).toBe(true);
    expect(tabListsProducts("product")).toBe(true);
    expect(tabListsProducts("page")).toBe(false);
    expect(tabListsProducts("article")).toBe(false);
  });
});
