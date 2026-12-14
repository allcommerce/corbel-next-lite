import { describe, expect, it } from "vitest";

import { articleNeighbours, articleShareLinks, readingMinutes, relatedArticles } from "@/lib/blog";

const list = [
  { handle: "newest", tags: ["Care"] },
  { handle: "middle", tags: ["Materials", "Care"] },
  { handle: "older", tags: ["Materials"] },
  { handle: "oldest", tags: [] },
];

describe("readingMinutes", () => {
  it("counts words outside tags at 250 a minute, rounded down like Liquid, at least one", () => {
    expect(readingMinutes(`<p>${"word ".repeat(450)}</p>`)).toBe(1);
    expect(readingMinutes(`<p>${"word ".repeat(749)}</p>`)).toBe(2);
    expect(readingMinutes(`<p>${"word ".repeat(750)}</p>`)).toBe(3);
    expect(readingMinutes("<p>Short</p>")).toBe(1);
    expect(readingMinutes("")).toBe(1);
  });
});

describe("articleNeighbours", () => {
  it("returns the older article as previous and the newer as next", () => {
    expect(articleNeighbours(list, "middle")).toEqual({ next: list[0], previous: list[2] });
    expect(articleNeighbours(list, "newest")).toEqual({ next: null, previous: list[1] });
    expect(articleNeighbours(list, "missing")).toEqual({ next: null, previous: null });
  });
});

describe("relatedArticles", () => {
  it("ranks shared tags first, then keeps newest-first order, and skips the article itself", () => {
    const related = relatedArticles(list, { handle: "older", tags: ["materials"] }, 3);
    expect(related.map((article) => article.handle)).toEqual(["middle", "newest", "oldest"]);
  });
});

describe("articleShareLinks", () => {
  it("encodes the URL and title for each network", () => {
    const links = articleShareLinks({
      imageUrl: "https://cdn.shopify.com/a.jpg",
      title: "Care & repair",
      url: "https://corbel.example/blogs/journal/care",
    });
    expect(links.map((link) => link.network)).toEqual(["x", "facebook", "pinterest", "email"]);
    expect(links[0].href).toBe(
      "https://x.com/intent/post?url=https%3A%2F%2Fcorbel.example%2Fblogs%2Fjournal%2Fcare&text=Care%20%26%20repair",
    );
    expect(links[2].href).toContain("&media=https%3A%2F%2Fcdn.shopify.com%2Fa.jpg");
  });
});
