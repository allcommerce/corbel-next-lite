import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.fn();
vi.mock("@/lib/shopify/storefront/server", () => ({
  storefront: { request: (...args: unknown[]) => request(...args) },
}));

const { filterBlogByTag } = await import("@/lib/blog");
const { fetchBlogWithAllArticles } = await import("@/lib/shopify/operations/blogs/server");

const article = (handle: string, tags: string[]) => ({
  authorV2: null,
  content: "",
  excerpt: "",
  handle,
  image: null,
  plainText: "",
  publishedAt: "2026-01-01T00:00:00Z",
  tags,
  title: handle,
});

const page = (nodes: unknown[], endCursor: string | null) => ({
  data: {
    blog: {
      articles: { nodes, pageInfo: { endCursor, hasNextPage: endCursor !== null } },
      handle: "journal",
      seo: null,
      title: "Journal",
    },
  },
});

describe("fetchBlogWithAllArticles", () => {
  beforeEach(() => request.mockReset());

  it("finds a tag that only appears past the first page of articles", async () => {
    request
      .mockResolvedValueOnce(page([article("new", ["News"])], "cursor-1"))
      .mockResolvedValueOnce(page([article("old", ["Material stories"])], null));
    const blog = await fetchBlogWithAllArticles({ handle: "journal" });
    const tagged = blog && filterBlogByTag(blog, "material-stories");
    expect(tagged?.tag).toBe("Material stories");
    expect(tagged?.blog.articles.map((item) => item.handle)).toEqual(["old"]);
    expect(request.mock.calls[1][1]).toMatchObject({ variables: { after: "cursor-1" } });
  });

  it("returns undefined for an unknown blog", async () => {
    request.mockResolvedValueOnce({ data: { blog: null } });
    expect(await fetchBlogWithAllArticles({ handle: "nope" })).toBeUndefined();
  });
});
