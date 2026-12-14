import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ArticlePage } from "@/components/blog/article-page";
import { ArticleShare } from "@/components/blog/article-share";
import { articleShareLinks, authorInitials } from "@/lib/blog";
import type { BlogArticle } from "@/lib/blog/types";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const ARTICLE: BlogArticle = {
  author: "Corbel Studio",
  blogHandle: "journal",
  blogTitle: "Journal",
  body: "<p>Solid wood is forgiving.</p>",
  excerpt: "",
  handle: "caring-for-solid-wood",
  image: { altText: "Oak", height: 900, url: "https://cdn.shopify.com/a.jpg", width: 1600 },
  publishedAt: "2026-03-01T10:00:00Z",
  readingMinutes: 4,
  seo: { description: "", title: "" },
  tags: ["Care", "Wood"],
  title: "Caring for Solid Wood",
};

const render = (article: BlogArticle) =>
  renderToStaticMarkup(createElement(ArticlePage, { article }));

describe("article page (Liquid main-article)", () => {
  it("puts a left-aligned page title under Home › Journal", () => {
    const html = render(ARTICLE);
    expect(html).toMatch(
      /<h1 class="font-heading text-\[clamp\(2rem,4vw,3\.25rem\)\][^"]*">Caring for Solid Wood<\/h1>/,
    );
    expect(/<header[^>]*>.*<\/header>/.exec(html)?.[0]).not.toContain("text-center");
    expect(html.indexOf(">Journal<")).toBeLessThan(html.indexOf("<h1"));
  });

  it("frames the hero at 16:9 on phones and 21:9 from 750px, capped at 80svh", () => {
    const html = render(ARTICLE);
    expect(html).toMatch(/data-slot="article-hero"/);
    expect(html).toContain("aspect-16/9 max-h-[80svh]");
    expect(html).toContain("min-[750px]:aspect-21/9");
  });

  it("draws the byline row: initials avatar, author, date and read time, tags on the right", () => {
    const html = render(ARTICLE);
    const meta = /data-slot="article-meta">(.*?)<\/ul><\/div>/.exec(html)?.[0] ?? "";
    expect(meta).toContain(">CS</span>");
    expect(meta).toContain(">Corbel Studio</span>");
    expect(meta).toContain("min read");
    expect(meta).toContain("min-[750px]:ms-auto");
    expect(meta).toMatch(/href="\/blogs\/journal\/tagged\/care"[^>]*>Care</);
    expect(render({ ...ARTICLE, tags: ["studio-visits"] })).toContain(">Studio visits</a>");
    expect(meta).toContain("bg-muted");
  });

  // Liquid's tags are flex items (.article-meta__tags); a block li around the pill adds the 16px body strut, 1px taller.
  it("lays each tag pill out as a flex item, so a wrapped tag row is the pill's height", () => {
    const html = render(ARTICLE);
    expect(html).toMatch(/<li class="flex"><a[^>]*href="\/blogs\/journal\/tagged\/care"/);
  });

  it("runs the body the full width of the page", () => {
    const html = render(ARTICLE);
    expect(html).toContain("max-w-none");
    expect(html).not.toContain("max-w-2xl");
  });

  it("closes with an author card, falling back to Liquid's default bio", () => {
    const html = render(ARTICLE);
    expect(html).toMatch(/data-slot="author-bio"/);
    expect(html).toContain("Writes for the studio journal.");
    expect(render({ ...ARTICLE, authorBio: "Makes chairs." })).toContain("Makes chairs.");
    expect(render({ ...ARTICLE, author: "" })).not.toContain("author-bio");
  });

  it("takes two initials", () => {
    expect(authorInitials("Corbel Studio")).toBe("CS");
    expect(authorInitials("elena  marsh rossi")).toBe("EM");
    expect(authorInitials("Yuki")).toBe("Y");
  });
});

describe("article share", () => {
  it("lists X, Facebook, Pinterest, copy link, email, as Liquid", () => {
    const html = renderToStaticMarkup(
      createElement(ArticleShare, {
        links: articleShareLinks({ title: "T", url: "https://shop.example/a" }),
        url: "https://shop.example/a",
      }),
    );
    const order = [...html.matchAll(/aria-label="([^"]+)"/g)].map((match) => match[1]);
    expect(order).toEqual([
      "Share on X",
      "Share on Facebook",
      "Pin on Pinterest",
      "Copy link",
      "Share by email",
    ]);
    expect(html).toContain("border-y border-border py-5");
    expect(html).toContain("size-10");
    expect(html).toContain("lucide-copy");
  });
});

describe("related articles and previous/next", () => {
  const more = source("components/blog/article-more.tsx");

  it("puts the related cards first, swiping one at a time on phones", () => {
    expect(more.indexOf("Related articles")).toBeLessThan(
      more.indexOf('aria-label="More articles"'),
    );
    expect(more).toContain("<BlogCarousel");
  });

  it("draws previous/next as bordered cards, two columns from 750px", () => {
    expect(more).toContain("rounded-media border border-border px-6 py-5");
    expect(more).toContain("min-[750px]:grid-cols-2");
    expect(more).toContain("line-clamp-2");
  });
});
