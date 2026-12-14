import { describe, expect, it } from "vitest";

import { predictiveSearchHandlers } from "@/lib/search/request";

const product = (title: string) => ({
  __typename: "Product",
  featuredImage: null,
  handle: title.toLowerCase().replaceAll(" ", "-"),
  id: `gid://shopify/Product/${title}`,
  priceRange: { minVariantPrice: { amount: "10.0", currencyCode: "USD" } },
  selectedOrFirstAvailableVariant: null,
  title,
  trackingParameters: null,
});

function fakeStorefront({
  predicted,
  searched,
}: {
  predicted: ReturnType<typeof product>[];
  searched: ReturnType<typeof product>[] | Error;
}) {
  const calls: { doc: string; variables: Record<string, unknown> }[] = [];
  const graphql = async (doc: unknown, options: { variables: Record<string, unknown> }) => {
    const source = String(doc);
    calls.push({ doc: source, variables: options.variables });
    if (source.includes("predictiveSearch(")) {
      return {
        data: {
          predictiveSearch: {
            articles: [],
            collections: [],
            pages: [],
            products: predicted,
            queries: [{ styledText: "oat", text: "oat" }],
          },
        },
        headers: new Headers(),
      };
    }
    if (searched instanceof Error) throw searched;
    return { data: { search: { nodes: searched } }, headers: new Headers() };
  };
  return { calls, storefrontClient: { graphql } };
}

async function predict(url: string, storefront: ReturnType<typeof fakeStorefront>) {
  const result = await predictiveSearchHandlers.get({
    request: new Request(`https://shop.test${url}`),
    // oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the two queries the route sends.
    storefrontClient: storefront.storefrontClient as any,
  });
  if (result.type !== "json") throw new Error(`Expected JSON, got ${result.type}`);
  return result.data as {
    items: { products: { title: string }[]; queries: unknown[] };
    total: number;
  };
}

describe("predictive search route", () => {
  it("leads with the products full search ranks first", async () => {
    const storefront = fakeStorefront({
      predicted: [product("Oat Cushion"), product("Ridge Chair"), product("Oslo Chair")],
      searched: [product("Oak Coffee Table"), product("Ridge Chair")],
    });
    const data = await predict("/api/predictive-search?q=oak&limit=3", storefront);
    expect(data.items.products.map((p) => p.title)).toEqual([
      "Oak Coffee Table",
      "Ridge Chair",
      "Oat Cushion",
    ]);
    expect(data.items.queries).toHaveLength(1);
    expect(data.total).toBe(4);
  });

  it("finds products for a misspelling predictive search misses", async () => {
    const storefront = fakeStorefront({
      predicted: [],
      searched: [product("Oslo Dining Chair")],
    });
    const data = await predict("/api/predictive-search?q=chiar", storefront);
    expect(data.items.products.map((p) => p.title)).toEqual(["Oslo Dining Chair"]);
    const search = storefront.calls.find((call) => !call.doc.includes("predictiveSearch("));
    expect(search?.variables).toMatchObject({ first: 5, query: "chiar" });
  });

  it("keeps predictive results when full search fails", async () => {
    const storefront = fakeStorefront({
      predicted: [product("Oat Cushion")],
      searched: new Error("network"),
    });
    const data = await predict("/api/predictive-search?q=oa", storefront);
    expect(data.items.products.map((p) => p.title)).toEqual(["Oat Cushion"]);
  });

  it("skips full search when products are not requested", async () => {
    const storefront = fakeStorefront({ predicted: [], searched: [product("Oak Table")] });
    const data = await predict("/api/predictive-search?q=oak&types=QUERY", storefront);
    expect(data.items.products).toEqual([]);
    expect(storefront.calls).toHaveLength(1);
  });
});
