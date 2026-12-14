import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { listedCollections } from "@/lib/collections";
import { shopConfig } from "@/lib/config";
import { collectionProductsCount } from "@/lib/shopify/transforms/sections";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("listedCollections", () => {
  const collections = [{ handle: "seating" }, { handle: "cart-upsell" }, { handle: "sale" }];

  it("leaves out the hidden handles and keeps the merchant's order", () => {
    expect(listedCollections(collections, ["cart-upsell"])).toEqual([
      { handle: "seating" },
      { handle: "sale" },
    ]);
  });

  it("keeps every collection when nothing is hidden", () => {
    expect(listedCollections(collections, [])).toEqual(collections);
  });
});

describe("collectionProductsCount", () => {
  const ids = (n: number) => Array.from({ length: n }, (_, index) => ({ id: `p${index}` }));
  const availability = { id: "filter.v.availability", values: [{ count: 8 }, { count: 1 }] };

  // best-sellers in the demo catalog: 8 products; the Belgian linen throw has a sold-out colour, so the facet says 9.
  it("counts the ids, so a product with mixed stock counts once", () => {
    expect(
      collectionProductsCount({
        filters: [availability],
        nodes: ids(8),
        pageInfo: { hasNextPage: false },
      }),
    ).toBe(8);
  });

  it("counts an empty collection as 0", () => {
    expect(
      collectionProductsCount({ filters: [], nodes: [], pageInfo: { hasNextPage: false } }),
    ).toBe(0);
  });

  it("falls back to the availability facet past one page", () => {
    expect(
      collectionProductsCount({
        filters: [{ id: "filter.v.availability", values: [{ count: 240 }, { count: 30 }] }],
        nodes: ids(250),
        pageInfo: { hasNextPage: true },
      }),
    ).toBe(270);
  });

  it("is unknown past one page without the facet", () => {
    expect(
      collectionProductsCount({ filters: [], nodes: ids(250), pageInfo: { hasNextPage: true } }),
    ).toBeNull();
  });
});

// Liquid's list-collections template: "All collections", 3 columns from 750px (2 below), 4:3 cards with the title and count on a panel over the image.
describe("collections list page", () => {
  const page = read("app/[locale]/collections/page.tsx");
  const card = read("components/collections/collection-card.tsx");
  const query = read("lib/shopify/operations/collections/server.ts");

  it("hides the cart upsell collection and the configured handles", () => {
    expect(page).toContain("listedCollections(");
    expect(page).toContain("hiddenCollectionHandles()");
    expect(Array.isArray(shopConfig.collections.hiddenHandles)).toBe(true);
  });

  it("titles the page as Liquid does, with the intro under the heading", () => {
    expect(page).toContain('title="All collections"');
    expect(page).toContain("Browse our curated collections.");
  });

  it("lays the grid out in 2 columns, then 3 a step wider apart from 750px", () => {
    expect(page).toContain("grid-cols-2 gap-4");
    expect(page).toContain("min-[750px]:grid-cols-3 min-[750px]:gap-6");
    expect(page).not.toContain("lg:grid-cols-4");
  });

  it("draws 4:3 cards with the serif title and the product count", () => {
    expect(card).toContain("aspect-4/3");
    expect(card).toContain("--font-corbel-heading");
    expect(card).toContain("productCountLabel(");
    expect(card).not.toContain("aspect-square");
  });

  it("counts the product ids, with the availability facet past one page", () => {
    const listing = query.slice(query.indexOf("getCollectionsWithFeaturedImage"));
    const body = listing.slice(0, listing.indexOf("`,"));
    expect(body).toMatch(/productIds: products\(first: 250\) \{\s*nodes \{\s*id/);
    expect(body).toContain("hasNextPage");
    expect(body).toContain("filters {");
    expect(query).toContain("collectionProductsCount(node.productIds)");
    const fragment = read("lib/shopify/fragments/sections/index.ts");
    expect(fragment).toMatch(/products\(first: 250\) \{\s*nodes \{\s*id/);
  });
});
