import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { blogTags, paginateBlog, parsePageParam, tagLabel } from "@/lib/blog";
import { paginationParts } from "@/lib/pagination";

const items = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ handle: `a${index + 1}` }));

describe("tagLabel", () => {
  it("turns a tag handle into words, as the Liquid demo's tags read", () => {
    expect(tagLabel("studio-visits")).toBe("Studio visits");
    expect(tagLabel("wood")).toBe("Wood");
  });

  it("keeps a tag the merchant already wrote as words", () => {
    expect(tagLabel("Material stories")).toBe("Material stories");
    expect(tagLabel("IKEA hacks")).toBe("IKEA hacks");
  });
});

describe("blogTags", () => {
  it("lists every tag once, by its label, alphabetically", () => {
    const tags = blogTags([
      { tags: ["wood", "material-stories"] },
      { tags: ["Material stories", "care"] },
    ]);
    expect(tags).toEqual([
      { handle: "care", label: "Care" },
      { handle: "material-stories", label: "Material stories" },
      { handle: "wood", label: "Wood" },
    ]);
  });
});

describe("parsePageParam", () => {
  it("reads a positive whole page number and falls back to 1", () => {
    expect(parsePageParam("2")).toBe(2);
    expect(parsePageParam(["3", "4"])).toBe(3);
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-2")).toBe(1);
    expect(parsePageParam("2.5")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
  });
});

describe("paginateBlog", () => {
  it("leads page 1 with a featured article and still fills the grid, as Liquid pages by one extra", () => {
    const page = paginateBlog(items(9), { featured: true, page: 1, perPage: 6 });
    expect(page.featured?.handle).toBe("a1");
    expect(page.articles.map((article) => article.handle)).toEqual([
      "a2",
      "a3",
      "a4",
      "a5",
      "a6",
      "a7",
    ]);
    expect(page.pages).toBe(2);
  });

  it("shows the rest on later pages without a featured article", () => {
    const page = paginateBlog(items(9), { featured: true, page: 2, perPage: 6 });
    expect(page.featured).toBeNull();
    expect(page.articles.map((article) => article.handle)).toEqual(["a8", "a9"]);
  });

  it("pages by the grid size alone without a featured article", () => {
    const page = paginateBlog(items(9), { featured: false, page: 2, perPage: 6 });
    expect(page.articles.map((article) => article.handle)).toEqual(["a7", "a8", "a9"]);
    expect(page.pages).toBe(2);
  });

  it("returns an empty page past the last one", () => {
    const page = paginateBlog(items(3), { featured: true, page: 4, perPage: 6 });
    expect(page.articles).toEqual([]);
    expect(page.featured).toBeNull();
    expect(page.pages).toBe(1);
  });
});

describe("blog index markup", () => {
  const source = readFileSync("components/blog/blog-index.tsx", "utf8");
  const card = readFileSync("components/blog/article-card.tsx", "utf8");

  it("draws the featured article as a 60/40 card with its badge", () => {
    expect(source).toMatch(/min-\[750px\]:grid-cols-\[1\.5fr_1fr\]/);
    expect(source).toMatch(/Featured/);
    expect(source).toMatch(/aspect-4\/3/);
  });

  it("offers the tag filter as pills and subscribes to the journal", () => {
    expect(source).toMatch(/aria-label="Filter by tag"/);
    expect(source).toMatch(/rounded-full/);
    expect(source).toMatch(/Subscribe to the Journal/);
    expect(source).toMatch(/<PageHeader/);
  });

  // Liquid section-blog-article.css .blog-filters__chip: 8px by 20px padding inside the 44px minimum.
  it("pads filter pills as Liquid's chips, so a long label grows them the same way", () => {
    const pill = source.slice(source.indexOf("function TagPill("));
    expect(pill).toContain("min-h-11");
    expect(pill).toContain("px-5 py-2");
  });

  // Liquid section-blog-article.css .blog-featured__content: 24px padding on phones, 32px through 1024px, 48px by 40px
  // above; the excerpt is main-blog.liquid's `truncatewords: 36`, never clamped to a line count.
  it("pads the featured card's copy as Liquid's and cuts its excerpt at 36 words", () => {
    const featured = source.slice(source.indexOf("function FeaturedArticle("));
    expect(featured).toContain(
      '"flex flex-col justify-center p-6 min-[750px]:p-8 min-[1025px]:px-10 min-[1025px]:py-12"',
    );
    expect(featured).toContain("truncateWords(article.excerpt, FEATURED_EXCERPT_WORDS)");
    expect(source).toContain("const FEATURED_EXCERPT_WORDS = 36;");
    expect(featured).not.toContain("line-clamp");
  });

  it("labels card tags in words, never as raw handles", () => {
    expect(card).toMatch(/tagLabel\(tag\)/);
  });
});

describe("paginationParts", () => {
  it("lists every page when five or fewer fit", () => {
    expect(paginationParts(1, 1)).toEqual([1]);
    expect(paginationParts(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("keeps first and last page and folds the rest into gaps, never more than five slots", () => {
    expect(paginationParts(1, 50)).toEqual([1, 2, 3, null, 50]);
    expect(paginationParts(3, 50)).toEqual([1, 2, 3, null, 50]);
    expect(paginationParts(25, 50)).toEqual([1, null, 25, null, 50]);
    expect(paginationParts(48, 50)).toEqual([1, null, 48, 49, 50]);
    expect(paginationParts(50, 50)).toEqual([1, null, 48, 49, 50]);
    for (let page = 1; page <= 50; page++) {
      const parts = paginationParts(page, 50);
      expect(parts.length).toBeLessThanOrEqual(5);
      expect(parts).toContain(page);
    }
  });

  it("drives the blog pagination instead of a row of every page", () => {
    const source = readFileSync("components/blog/blog-index.tsx", "utf8");
    expect(source).toMatch(/paginationParts\(page, pages\)/);
    expect(source).not.toMatch(/Array\.from\(\{ length: pages \}/);
  });
});
