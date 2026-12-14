import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/shopify/operations/brand/server", () => ({
  fetchShopBrand: vi.fn().mockRejectedValue(new Error("Shopify 503")),
}));

const { getShopBrand } = await import("@/lib/brand/server");

describe("getShopBrand", () => {
  it("rejects on a Shopify failure so the cached read never stores a missing logo", async () => {
    await expect(getShopBrand()).rejects.toThrow("Shopify 503");
  });
});
