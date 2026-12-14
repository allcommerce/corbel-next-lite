import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { pickedSortValue } from "@/lib/collections";
import { withPriceFilter } from "@/lib/filters";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("collection route skeleton", () => {
  it("draws the one skeleton the collection page resolves into", () => {
    const page = read("app/[locale]/collections/[handle]/page.tsx");
    expect(page).toContain("<Suspense fallback={<CollectionDetailSkeleton />}>");
    const skeleton = read("components/collections/collection-page.tsx");
    expect(skeleton).toMatch(/export function CollectionDetailSkeleton\(\) \{/);
  });
});

describe("withPriceFilter", () => {
  it("replaces only the price, keeping the filters applied since the field changed", () => {
    const latest = [{ productVendor: "Corbel" }, { price: { min: 1 } }];
    expect(withPriceFilter(latest, 10, null)).toEqual([
      { productVendor: "Corbel" },
      { price: { min: 10 } },
    ]);
    expect(withPriceFilter(latest, null, null)).toEqual([{ productVendor: "Corbel" }]);
  });

  it("is applied to the filters current when the debounce fires, and a clear cancels it", () => {
    const client = read("components/collections/filters-client.tsx");
    expect(client).toContain("withPriceFilter(filtersRef.current, min, max)");
    expect(client).toContain(
      "if (hadFilters.current && state.filters.length === 0) cancelPriceCommit();",
    );
  });
});

describe("pickedSortValue", () => {
  it("falls back to the page's default order, then the store's own", () => {
    expect(pickedSortValue(null, "title-ascending")).toBe("title-ascending");
    expect(pickedSortValue(null, undefined)).toBe("manual");
    expect(pickedSortValue("price-ascending", "title-ascending")).toBe("price-ascending");
    expect(read("components/collections/sort-select.tsx")).toContain(
      "pickedSortValue(value, defaultSort)",
    );
  });
});
