import { describe, expect, it } from "vitest";

import {
  browseResultTotal,
  FILTER_SHEET_PRESS_SCRIPT,
  FILTER_SHEET_REQUESTED_ATTRIBUTE,
  requestFilterSheet,
} from "@/lib/collections";
import type { BrowseResults } from "@/lib/collections/types";
import type { Filter } from "@/lib/filters/types";

const availability: Filter = {
  id: "filter.v.availability",
  label: "Availability",
  paramKey: "filter.v.availability",
  type: "list",
  values: [
    { count: 49, id: "a1", input: '{"available":true}', label: "In stock", value: "1" },
    { count: 3, id: "a0", input: '{"available":false}', label: "Out of stock", value: "0" },
  ],
};
const color: Filter = {
  id: "filter.v.option.color",
  label: "Color",
  paramKey: "filter.v.option.color",
  type: "list",
  values: [
    {
      count: 4,
      id: "c1",
      input: '{"variantOption":{"name":"color","value":"Oak"}}',
      label: "Oak",
      value: "Oak",
    },
  ],
};

function page(count: number, hasNextPage: boolean): Pick<BrowseResults, "pageInfo" | "products"> {
  return {
    pageInfo: { endCursor: null, hasNextPage, hasPreviousPage: false, startCursor: null },
    products: Array.from({ length: count }) as BrowseResults["products"],
  };
}

describe("browseResultTotal", () => {
  it("uses the total Shopify reports", () => {
    expect(
      browseResultTotal({ dataSearch: "", facets: { filters: [] }, total: 61, ...page(40, true) }),
    ).toBe(61);
  });

  it("counts a lone page itself, which needs no facet", () => {
    expect(browseResultTotal({ dataSearch: "", facets: { filters: [] }, ...page(10, false) })).toBe(
      10,
    );
  });

  it("adds the availability counts when more pages follow", () => {
    expect(
      browseResultTotal({
        dataSearch: "",
        facets: { filters: [color, availability] },
        ...page(40, true),
      }),
    ).toBe(52);
  });

  it("counts only the availability values applied", () => {
    expect(
      browseResultTotal({
        dataSearch: "filter.v.availability=1",
        facets: { filters: [availability] },
        ...page(40, true),
      }),
    ).toBe(49);
  });

  it("has no count past one page without an availability filter", () => {
    expect(
      browseResultTotal({ dataSearch: "", facets: { filters: [color] }, ...page(40, true) }),
    ).toBeNull();
  });
});

describe("FILTER_SHEET_PRESS_SCRIPT", () => {
  it("marks the page with the attribute the drawer reads, for presses on Filters triggers", () => {
    expect(FILTER_SHEET_PRESS_SCRIPT).toContain(`"${FILTER_SHEET_REQUESTED_ATTRIBUTE}"`);
    expect(FILTER_SHEET_PRESS_SCRIPT).toContain('closest("[data-filter-sheet-trigger]")');
    expect(() => new Function(FILTER_SHEET_PRESS_SCRIPT)).not.toThrow();
  });
});

describe("requestFilterSheet", () => {
  it("records a press on a hydrated fallback, where the inline script never ran", () => {
    const attrs = new Set<string>();
    requestFilterSheet({ setAttribute: (name) => attrs.add(name) });
    expect(attrs.has(FILTER_SHEET_REQUESTED_ATTRIBUTE)).toBe(true);
  });
});
