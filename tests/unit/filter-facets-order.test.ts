import { describe, expect, it } from "vitest";

import { transformShopifyFilters } from "@/lib/shopify/transforms/filters";

type Filters = Parameters<typeof transformShopifyFilters>[0];

const list = (id: string, label: string, inputs: Array<[string, number, string]>) => ({
  id,
  label,
  presentation: null,
  type: "LIST",
  values: inputs.map(([valueLabel, count, input]) => ({
    count,
    id: `${id}.${valueLabel}`,
    input,
    label: valueLabel,
    swatch: null,
  })),
});

const filters = [
  list("filter.v.availability", "Availability", [
    ["In stock", 12, '{"available":true}'],
    ["Out of stock", 0, '{"available":false}'],
  ]),
  {
    id: "filter.v.price",
    label: "Price",
    presentation: null,
    type: "PRICE_RANGE",
    values: [
      { count: 0, id: "p", input: '{"price":{"min":0,"max":2400}}', label: "Price", swatch: null },
    ],
  },
  list("filter.p.product_type", "Product type", [["Sofa", 3, '{"productType":"Sofa"}']]),
  list("filter.v.option.wood", "Wood", [
    ["Oak", 5, '{"variantOption":{"name":"Wood","value":"Oak"}}'],
    ["Walnut", 5, '{"variantOption":{"name":"Wood","value":"Walnut"}}'],
  ]),
] as unknown as Filters;

describe("transformShopifyFilters, Liquid's collection.filters loop", () => {
  it("keeps the store's order and says where the price group sits in it", () => {
    const facets = transformShopifyFilters(filters, { currencyCode: "USD" });
    expect(facets.filters.map((filter) => filter.label)).toEqual([
      "Availability",
      "Product type",
      "Wood",
    ]);
    // Availability, then Price: Liquid renders every group where Search & Discovery puts it.
    expect(facets.pricePosition).toBe(1);
  });

  it("keeps a group with a single value, as Liquid's facet-filter-group does", () => {
    const facets = transformShopifyFilters(filters);
    const availability = facets.filters.find((filter) => filter.id === "filter.v.availability");
    expect(availability?.values.map((value) => value.label)).toEqual(["In stock"]);
    expect(facets.filters.find((filter) => filter.label === "Product type")?.values).toHaveLength(
      1,
    );
  });

  it("puts the price group last when the store lists no price filter before the others", () => {
    const facets = transformShopifyFilters([filters[2], filters[1]] as Filters);
    expect(facets.pricePosition).toBe(1);
    expect(transformShopifyFilters([filters[2]] as Filters).pricePosition).toBeUndefined();
  });
});
