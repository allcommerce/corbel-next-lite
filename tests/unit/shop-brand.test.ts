import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.fn();
vi.mock("@/lib/shopify/storefront/server", () => ({
  storefront: { request: (...args: unknown[]) => request(...args) },
}));

const { fetchShopBrand } = await import("@/lib/shopify/operations/brand/server");

describe("fetchShopBrand", () => {
  beforeEach(() => request.mockReset());

  it("returns the brand logo with the shop name as fallback alt text", async () => {
    request.mockResolvedValueOnce({
      data: {
        shop: {
          brand: {
            logo: { image: { altText: null, height: 80, url: "https://cdn/logo.png", width: 320 } },
          },
          name: "Corbel",
        },
      },
    });
    expect(await fetchShopBrand()).toEqual({
      logo: { altText: "Corbel", height: 80, url: "https://cdn/logo.png", width: 320 },
    });
  });

  it("returns no logo when the shop has none, so the header shows the wordmark", async () => {
    request.mockResolvedValueOnce({ data: { shop: { brand: null, name: "Corbel" } } });
    expect(await fetchShopBrand()).toEqual({ logo: null });
  });
});
