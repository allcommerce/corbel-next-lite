import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SearchContentList } from "@/components/search/search-content-list";
import type { SearchContentResult } from "@/lib/search/types";

const article: SearchContentResult = {
  article: {
    author: "Corbel Studio",
    blogHandle: "journal",
    blogTitle: "Journal",
    excerpt: "Oak or walnut? A practical guide to the two hardwoods we build with most.",
    handle: "material-stories-oak-versus-walnut",
    image: null,
    publishedAt: "2026-10-13T00:00:00Z",
    readingMinutes: 3,
    seo: { description: "", title: "" },
    tags: ["Material stories", "Wood"],
    title: "Material Stories — Oak vs Walnut",
  },
  excerpt: "Oak or walnut?",
  href: "/blogs/journal/material-stories-oak-versus-walnut",
  id: "gid://shopify/Article/1",
  image: null,
  title: "Material Stories — Oak vs Walnut",
  type: "article",
};

// Liquid's search renders articles with the shared article-card: tags, date, reading time, author, Read more.
describe("search article results", () => {
  const html = renderToStaticMarkup(
    createElement(SearchContentList, {
      moreHref: null,
      namedGroups: true,
      results: [article],
      types: ["page", "article"],
    }),
  );

  it("uses the blog's article card under the Articles heading", () => {
    expect(html).toContain('aria-label="Tags"');
    expect(html).toContain('<time dateTime="2026-10-13T00:00:00Z">');
    expect(html).toContain("3 min read");
    expect(html).toContain("Corbel Studio");
    expect(html).toContain("Read more");
    expect(html).toMatch(
      /<h3[^>]*><a[^>]*href="\/blogs\/journal\/material-stories-oak-versus-walnut"/,
    );
  });

  it("asks Shopify for the blog card's fields on each article result", () => {
    const source = readFileSync("lib/shopify/operations/search/server.ts", "utf8");
    expect(source).toContain("...ArticleSummaryFields");
    expect(source).toContain("...BlogFields");
    expect(source).toContain("article: transformArticle(node, node.blog)");
  });
});
