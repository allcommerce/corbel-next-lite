import { describe, expect, it } from "vitest";

import { isMissingShopifyPage, shopifyPageDocumentHandle } from "@/lib/pages/request";

const request = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://shop.test${path}`, { headers });

function storefront(pages: Record<string, boolean> | Error) {
  const handles: string[] = [];
  return {
    graphql: async (_doc: unknown, { variables }: { variables: { handle: string } }) => {
      handles.push(variables.handle);
      if (pages instanceof Error) throw pages;
      return {
        data: { page: pages[variables.handle] ? { id: "gid://shopify/Page/1" } : null },
        headers: new Headers(),
      };
    },
    handles,
  };
}

// oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the page lookup.
const asClient = (fake: ReturnType<typeof storefront>) => fake as any;

describe("shopifyPageDocumentHandle", () => {
  it("reads the handle of a page document request", () => {
    expect(shopifyPageDocumentHandle(request("/pages/about"))).toBe("about");
    expect(shopifyPageDocumentHandle(request("/pages/caf%C3%A9/"))).toBe("café");
  });

  it("skips RSC, prefetch, Markdown, nested and other paths", () => {
    expect(shopifyPageDocumentHandle(request("/pages/about", { rsc: "1" }))).toBeNull();
    expect(
      shopifyPageDocumentHandle(request("/pages/about", { "next-router-prefetch": "1" })),
    ).toBeNull();
    expect(shopifyPageDocumentHandle(request("/pages/about.md"))).toBeNull();
    expect(shopifyPageDocumentHandle(request("/pages/a/b"))).toBeNull();
    expect(shopifyPageDocumentHandle(request("/products/about"))).toBeNull();
    expect(
      shopifyPageDocumentHandle(new Request("https://shop.test/pages/about", { method: "POST" })),
    ).toBeNull();
  });
});

describe("isMissingShopifyPage", () => {
  it("is true only for handles Shopify has no page for", async () => {
    const fake = storefront({ "missing-test-a-exists": true });
    expect(await isMissingShopifyPage(request("/pages/missing-test-a-gone"), asClient(fake))).toBe(
      true,
    );
    expect(
      await isMissingShopifyPage(request("/pages/missing-test-a-exists"), asClient(fake)),
    ).toBe(false);
    expect(await isMissingShopifyPage(request("/collections/x"), asClient(fake))).toBe(false);
    expect(fake.handles).toEqual(["missing-test-a-gone", "missing-test-a-exists"]);
  });

  it("remembers answers for a minute", async () => {
    const fake = storefront({});
    const path = "/pages/missing-test-b";
    expect(await isMissingShopifyPage(request(path), asClient(fake), 0)).toBe(true);
    expect(await isMissingShopifyPage(request(path), asClient(fake), 59_000)).toBe(true);
    expect(fake.handles).toHaveLength(1);
    await isMissingShopifyPage(request(path), asClient(fake), 61_000);
    expect(fake.handles).toHaveLength(2);
  });

  it("lets the page render when the lookup fails", async () => {
    const fake = storefront(new Error("timeout"));
    expect(await isMissingShopifyPage(request("/pages/missing-test-c"), asClient(fake))).toBe(
      false,
    );
  });
});
