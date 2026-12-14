import { describe, expect, it } from "vitest";

import { clearedFiltersSearch } from "@/components/collections/filters-client";

// Liquid's facet "Clear all" keeps the search term on search; the no-JS address must too.
describe("Clear all address", () => {
  it("keeps search's q and type, drops the filters and the page, keeps the sort", () => {
    const browse = new URLSearchParams("filter.v.availability=1&sort_by=price-ascending");
    const cleared = new URLSearchParams("sort_by=price-ascending");
    expect(
      clearedFiltersSearch(
        "q=oak&type=product&filter.v.availability=1&sort_by=price-ascending&page=2",
        browse,
        cleared,
      ),
    ).toBe("q=oak&type=product&sort_by=price-ascending");
  });

  it("leaves a collection query with only its cleared browse params", () => {
    expect(
      clearedFiltersSearch(
        "filter.p.product_type=Sofa",
        new URLSearchParams("filter.p.product_type=Sofa"),
        new URLSearchParams(""),
      ),
    ).toBe("");
  });
});
