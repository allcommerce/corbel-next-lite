import { describe, expect, it } from "vitest";

import { filterBlogByTag, toTagHandle } from "@/lib/blog";
import type { Blog, BlogArticle } from "@/lib/blog/types";

const article = (handle: string, tags: string[]): BlogArticle => ({
  blogHandle: "journal",
  blogTitle: "Journal",
  excerpt: "",
  handle,
  image: null,
  publishedAt: "2026-11-01T00:00:00Z",
  readingMinutes: 1,
  seo: { description: "", title: handle },
  tags,
  title: handle,
});

const blog: Blog = {
  articles: [
    article("linen", ["Material stories", "linen"]),
    article("kyoto", ["studio-visits"]),
    article("oak", ["Material stories"]),
  ],
  handle: "journal",
  seo: { description: "", title: "Journal" },
  title: "Journal",
};

describe("blog tags", () => {
  it("handleizes tags the way Liquid tagged URLs do", () => {
    expect(toTagHandle("Material stories")).toBe("material-stories");
    expect(toTagHandle("  Café & Co. ")).toBe("café-co");
  });

  it("keeps only articles with the tag and returns its own spelling", () => {
    const tagged = filterBlogByTag(blog, "material-stories");
    expect(tagged?.tag).toBe("Material stories");
    expect(tagged?.blog.articles.map((item) => item.handle)).toEqual(["linen", "oak"]);
  });

  it("returns undefined for a tag no article carries", () => {
    expect(filterBlogByTag(blog, "styling")).toBeUndefined();
  });
});
