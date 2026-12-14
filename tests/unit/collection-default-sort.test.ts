import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  COLLECTION_DEFAULT_SORT_BY,
  collectionDefaultSort,
  withoutCollectionDefaultSort,
} from "@/lib/collections";
import { shopConfig } from "@/lib/config";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

// The Storefront API hides a collection's admin sort order; Liquid's select names it ("Best selling").
describe("collection default sort label", () => {
  it("names a collection's own order after its admin sort", () => {
    const { defaultSortBy } = shopConfig.collections;
    defaultSortBy.seating = "best-selling";
    try {
      expect(collectionDefaultSort("seating")).toEqual({
        label: "Best selling",
        sortExclude: ["best-selling"],
      });
    } finally {
      delete defaultSortBy.seating;
    }
  });

  it("calls an unlisted collection's order Featured and offers every sort", () => {
    expect(collectionDefaultSort("not-configured")).toEqual({ label: "Featured", sortExclude: [] });
  });

  it("passes the label and the hidden duplicate to the collection toolbar", () => {
    const page = read("app/[locale]/collections/[handle]/page.tsx");
    const detail = read("components/collections/collection-page.tsx");
    expect(page).toContain("collectionDefaultSort(handle)");
    expect(page).toContain("sortExclude={defaultSort.sortExclude}");
    expect(detail).toContain("manualSortLabel={manualSortLabel}");
  });
});

// Picking the collection's own order must query COLLECTION_DEFAULT and leave no sort_by in the URL.
describe("collection default sort pick", () => {
  it("asks the store for the collection default, not MANUAL", () => {
    const select = read("components/collections/sort-select.tsx");
    expect(COLLECTION_DEFAULT_SORT_BY).toBe("collection-default");
    expect(select).toContain("COLLECTION_DEFAULT_SORT_BY");
  });

  it("drops the collection default from the browse URL", () => {
    expect(withoutCollectionDefaultSort("?sort_by=collection-default")).toBe("");
    expect(
      withoutCollectionDefaultSort("?filter.v.availability=1&sort_by=collection-default"),
    ).toBe("?filter.v.availability=1");
    expect(withoutCollectionDefaultSort("?sort_by=price-ascending")).toBe(
      "?sort_by=price-ascending",
    );
    expect(withoutCollectionDefaultSort("")).toBe("");
    expect(read("components/collections/collection-browse-provider.tsx")).toContain(
      "withoutCollectionDefaultSort(resetsPage ? withoutPageParam(search) : search)",
    );
  });
});
