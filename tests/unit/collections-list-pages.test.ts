import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { COLLECTIONS_PER_PAGE, paginateCollectionList } from "@/lib/collections";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const titles = (list: { title: string }[]) => list.map((item) => item.title);

// Liquid's list-collections: Shopify's `collections` list A–Z by title, 12 to a page, a numbered pager.
describe("paginateCollectionList", () => {
  const all = ["Seating", "benches", "Best Sellers", "Candles", "Browse + Shop"].map((title) => ({
    title,
  }));

  it("sorts the whole list by title before cutting the page", () => {
    expect(titles(paginateCollectionList(all, 1, 2).collections)).toEqual([
      "benches",
      "Best Sellers",
    ]);
    expect(titles(paginateCollectionList(all, 3, 2).collections)).toEqual(["Seating"]);
  });

  it("counts the pages and leaves a page past the end empty", () => {
    expect(paginateCollectionList(all, 1, 2).pages).toBe(3);
    expect(paginateCollectionList(all, 9, 2).collections).toEqual([]);
    expect(paginateCollectionList([], 1).pages).toBe(1);
  });

  it("shows 12 collections a page", () => {
    expect(COLLECTIONS_PER_PAGE).toBe(12);
    const many = Array.from({ length: 25 }, (_, index) => ({ title: `C${index + 10}` }));
    expect(paginateCollectionList(many, 1).collections).toHaveLength(12);
    expect(paginateCollectionList(many, 3).collections).toHaveLength(1);
    expect(paginateCollectionList(many, 1).pages).toBe(3);
  });

  it("renders the page from ?page= with a numbered pager", () => {
    const page = read("app/[locale]/collections/page.tsx");
    expect(page).toContain("parsePageParam(");
    expect(page).toContain("paginateCollectionList(");
    expect(page).toContain("<CollectionsPagination");
  });
});
