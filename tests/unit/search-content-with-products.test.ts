import { describe, expect, it, vi } from "vitest";

const request = vi.fn();
vi.mock("@/lib/shopify/storefront/server", () => ({ storefront: { request } }));
vi.mock("@/lib/shopify/errors/server", () => ({ assertStorefrontOk: () => undefined }));
vi.mock("@/lib/shopify/html/server", () => ({ sanitizeShopifyHtml: (html: string) => html }));

const { fetchSearchContent } = await import("@/lib/shopify/operations/search/server");

// A search over every type: 33 results, of which Shopify returns two pages/articles; the rest are products.
const mixed = {
  data: {
    search: {
      nodes: [
        { __typename: "Product" },
        {
          __typename: "Page",
          body: "<p>About oak</p>",
          handle: "materials",
          id: "gid://shopify/Page/1",
          title: "Materials",
        },
        { __typename: "Product" },
      ],
      pageInfo: { endCursor: "next", hasNextPage: true },
      totalCount: 33,
    },
  },
};

describe("fetchSearchContent with products", () => {
  it("adds PRODUCT to the types and counts only the pages and articles it returned", async () => {
    request.mockResolvedValueOnce(mixed);
    const result = await fetchSearchContent({
      first: 24,
      query: "oak",
      types: ["page", "article"],
      withProducts: true,
    });
    expect(request.mock.calls[0]?.[1].variables.types).toEqual(["PAGE", "ARTICLE", "PRODUCT"]);
    expect(result.results.map(({ id }) => id)).toEqual(["gid://shopify/Page/1"]);
    expect(result.total).toBe(1);
    expect(result.nextCursor).toBeNull();
  });

  it("keeps Shopify's count and cursor for a content-only search", async () => {
    request.mockResolvedValueOnce(mixed);
    const result = await fetchSearchContent({ first: 24, query: "oak", types: ["page"] });
    expect(result.total).toBe(33);
    expect(result.nextCursor).toBe("next");
  });
});
