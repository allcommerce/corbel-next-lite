import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { generateMetadata } from "@/app/[locale]/[...missing]/page";
import { proxy } from "@/proxy";

vi.mock("@shopify/hydrogen", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@shopify/hydrogen")>()),
  handleShopifyRedirects: async () => null,
  handleShopifyRoutes: () => null,
}));

// Shopify knows no handle, so every page, product, collection, blog and article lookup is a miss.
vi.mock("@/lib/shopify/storefront/server", () => ({
  createRequestStorefrontClient: () => ({
    graphql: async () => ({
      data: { blog: null, collection: null, page: null, product: null },
      headers: new Headers(),
    }),
  }),
}));

const MISSING_PATHS = [
  "/nope-route",
  "/a/b/c",
  "/pages/missing-rewrite-page",
  "/products/missing-rewrite-product",
  "/collections/missing-rewrite-collection",
  "/blogs/missing-rewrite-blog",
  "/blogs/missing-rewrite-blog/tagged/chairs",
  "/blogs/journal/missing-rewrite-article",
];

describe("proxy: unknown URLs", () => {
  it("rewrite to the locale's missing route without forcing a 404, which Vercel answers with its bare 404 page", async () => {
    for (const path of MISSING_PATHS) {
      const response = await proxy(new NextRequest(`https://shop.test${path}`));
      expect([path, response.status, response.headers.get("x-middleware-rewrite")]).toEqual([
        path,
        200,
        "https://shop.test/en-US/_missing",
      ]);
    }
  });

  it("ignore a leftover market cookie", async () => {
    const request = new NextRequest("https://shop.test/nope-route", {
      headers: { cookie: "NEXT_LOCALE=en-CA" },
    });
    const response = await proxy(request);
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://shop.test/en-US/_missing");
  });

  it("leave known routes on their own page", async () => {
    const response = await proxy(new NextRequest("https://shop.test/search?q=chair"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBe(
      "https://shop.test/en-US/search?q=chair",
    );
  });
});

describe("missing route", () => {
  it("answers 404 from its metadata, before the shell streams with a 200", async () => {
    const params = Promise.resolve({ locale: "en-US", missing: ["_missing"] });
    await expect(
      generateMetadata({ params, searchParams: Promise.resolve({}) }),
    ).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});
