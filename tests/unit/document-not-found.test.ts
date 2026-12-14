import { describe, expect, it } from "vitest";

import { isMissingBlog, isMissingBlogArticle } from "@/lib/blog/request";
import { isMissingCollection } from "@/lib/collections/request";
import { isMissingProduct } from "@/lib/product/request";
import { createMissingDocumentCheck } from "@/lib/shopify/routing/request";

const request = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://shop.test${path}`, { headers });

function storefront(field: "collection" | "product", known: string[] | Error) {
  const handles: string[] = [];
  return {
    graphql: async (_doc: unknown, { variables }: { variables: { handle: string } }) => {
      handles.push(variables.handle);
      if (known instanceof Error) throw known;
      return {
        data: { [field]: known.includes(variables.handle) ? { id: "gid://shopify/X/1" } : null },
        headers: new Headers(),
      };
    },
    handles,
  };
}

// oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the existence lookup.
const asClient = (fake: ReturnType<typeof storefront>) => fake as any;

describe("isMissingProduct", () => {
  it("is true only for product handles Shopify does not know", async () => {
    const fake = storefront("product", ["oak-chair"]);
    expect(await isMissingProduct(request("/products/missing-p-gone"), asClient(fake))).toBe(true);
    expect(await isMissingProduct(request("/products/oak-chair"), asClient(fake))).toBe(false);
    expect(fake.handles).toEqual(["missing-p-gone", "oak-chair"]);
  });

  it("leaves other paths, RSC requests and Markdown mirrors alone", async () => {
    const fake = storefront("product", []);
    for (const path of ["/collections/x", "/products/a/b", "/products/x.md", "/products/x.json"]) {
      expect(await isMissingProduct(request(path), asClient(fake))).toBe(false);
    }
    expect(await isMissingProduct(request("/products/x", { rsc: "1" }), asClient(fake))).toBe(
      false,
    );
    expect(fake.handles).toEqual([]);
  });

  it("lets the product render when the lookup fails, and asks again next time", async () => {
    const fake = storefront("product", new Error("timeout"));
    expect(await isMissingProduct(request("/products/missing-p-err"), asClient(fake))).toBe(false);
    expect(await isMissingProduct(request("/products/missing-p-err"), asClient(fake))).toBe(false);
    expect(fake.handles).toHaveLength(2);
  });
});

describe("isMissingCollection", () => {
  it("is true only for collection handles Shopify does not know", async () => {
    const fake = storefront("collection", ["seating"]);
    expect(await isMissingCollection(request("/collections/missing-c-gone"), asClient(fake))).toBe(
      true,
    );
    expect(await isMissingCollection(request("/collections/seating/"), asClient(fake))).toBe(false);
  });

  it("never looks up /collections/all, which is a route rather than a Shopify collection", async () => {
    const fake = storefront("collection", []);
    expect(await isMissingCollection(request("/collections/all"), asClient(fake))).toBe(false);
    expect(await isMissingCollection(request("/collections"), asClient(fake))).toBe(false);
    expect(fake.handles).toEqual([]);
  });
});

function blogStorefront(articles: Record<string, string[]>) {
  const lookups: Record<string, string>[] = [];
  return {
    graphql: async (_doc: unknown, { variables }: { variables: Record<string, string> }) => {
      lookups.push(variables);
      const blogHandle = variables.blogHandle ?? variables.handle;
      const blog = articles[blogHandle];
      if (!blog) return { data: { blog: null }, headers: new Headers() };
      const article = blog.includes(variables.articleHandle)
        ? { id: "gid://shopify/Article/1" }
        : null;
      return {
        data: { blog: { articleByHandle: article, id: "gid://shopify/Blog/1" } },
        headers: new Headers(),
      };
    },
    lookups,
  };
}

describe("isMissingBlog", () => {
  it("is true only for blogs Shopify does not know, tag listings included", async () => {
    const fake = blogStorefront({ "journal-known": [] });
    const client = fake as unknown as Parameters<typeof isMissingBlog>[1];
    expect(await isMissingBlog(request("/blogs/missing-b-gone"), client)).toBe(true);
    expect(await isMissingBlog(request("/blogs/missing-b-gone2/tagged/oak"), client)).toBe(true);
    expect(await isMissingBlog(request("/blogs/journal-known"), client)).toBe(false);
    expect(await isMissingBlog(request("/blogs/journal-known/tagged/oak"), client)).toBe(false);
    expect(await isMissingBlog(request("/blogs/journal-known/an-article"), client)).toBe(false);
    expect(fake.lookups.map((lookup) => lookup.handle)).toEqual([
      "missing-b-gone",
      "missing-b-gone2",
      "journal-known",
    ]);
  });
});

describe("isMissingBlogArticle", () => {
  it("is true for an unknown article or blog, and keys the memo on both handles", async () => {
    const fake = blogStorefront({ "news-a": ["first"], "news-b": [] });
    const client = fake as unknown as Parameters<typeof isMissingBlog>[1];
    expect(await isMissingBlogArticle(request("/blogs/news-a/first"), client)).toBe(false);
    expect(await isMissingBlogArticle(request("/blogs/news-b/first"), client)).toBe(true);
    expect(await isMissingBlogArticle(request("/blogs/news-gone/first"), client)).toBe(true);
    expect(await isMissingBlogArticle(request("/blogs/news-a"), client)).toBe(false);
    expect(await isMissingBlogArticle(request("/blogs/news-a/tagged/x"), client)).toBe(false);
    expect(fake.lookups).toEqual([
      { articleHandle: "first", blogHandle: "news-a" },
      { articleHandle: "first", blogHandle: "news-b" },
      { articleHandle: "first", blogHandle: "news-gone" },
    ]);
  });
});

describe("createMissingDocumentCheck", () => {
  it("remembers answers for a minute", async () => {
    const asked: string[] = [];
    const isMissing = createMissingDocumentCheck({
      exists: async (handle) => {
        asked.push(handle);
        return false;
      },
      path: /^\/things\/([^/.]+)\/?$/,
    });
    // oxlint-disable-next-line typescript/no-explicit-any -- The lookup above ignores the client.
    const client = {} as any;
    expect(await isMissing(request("/things/a"), client, 0)).toBe(true);
    expect(await isMissing(request("/things/a"), client, 59_000)).toBe(true);
    expect(asked).toHaveLength(1);
    expect(await isMissing(request("/things/a"), client, 61_000)).toBe(true);
    expect(asked).toHaveLength(2);
  });

  it("keeps at most 500 handles, dropping expired ones first", async () => {
    const asked: string[] = [];
    const isMissing = createMissingDocumentCheck({
      exists: async (handle) => {
        asked.push(handle);
        return true;
      },
      path: /^\/things\/([^/.]+)\/?$/,
    });
    // oxlint-disable-next-line typescript/no-explicit-any -- The lookup above ignores the client.
    const client = {} as any;
    await isMissing(request("/things/old"), client, 0);
    for (let index = 0; index < 499; index++) {
      await isMissing(request(`/things/live-${index}`), client, 50_000);
    }
    await isMissing(request("/things/new"), client, 70_000);
    asked.length = 0;
    await isMissing(request("/things/live-0"), client, 70_000);
    await isMissing(request("/things/new"), client, 70_000);
    expect(asked).toEqual([]);
  });
});
