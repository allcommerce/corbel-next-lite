import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ArticlePage } from "@/components/blog/article-page";
import type { BlogArticle } from "@/lib/blog/types";

// One space for every run of whitespace, so a selector reads the same however the formatter wraps it.
const theme = readFileSync("app/corbel-theme.css", "utf8")
  .replace(/\s+/g, " ")
  .replace(/\( /g, "(")
  .replace(/ \)/g, ")");

/** Declarations of the last corbel-theme.css rule with exactly this selector. */
function lastRule(selector: string): string {
  const at = theme.lastIndexOf(`${selector} {`);
  return at === -1 ? "" : theme.slice(at, theme.indexOf("}", at));
}

const NOT_PROSE = ':not(:where([class~="not-prose"], [class~="not-prose"] *))';

// Liquid component-snippets.css, the shared :where(.rte) block every rich text takes.
describe("rich text rhythm, as Liquid's .rte", () => {
  it("sets h1–h4 at 1.3, after the 1.2 heading rule, still yielding to a leading utility and sparing not-prose", () => {
    const heading = theme.indexOf(":is(h1, h2, h3, h4, h5, h6).font-heading,");
    const rte = theme.lastIndexOf(`.prose :is(h1, h2, h3, h4)${NOT_PROSE} {`);
    expect(rte).toBeGreaterThan(heading);
    expect(lastRule(`.prose :is(h1, h2, h3, h4)${NOT_PROSE}`)).toContain(
      "line-height: var(--tw-leading, 1.3);",
    );
  });

  it("indents ordered lists 32px, unordered 24px, and gives items no inset of their own", () => {
    expect(lastRule(`.prose :where(ol)${NOT_PROSE}`)).toContain("padding-inline-start: 2rem;");
    expect(lastRule(`.prose :where(ul, ol)${NOT_PROSE}`)).toContain(
      "padding-inline-start: 1.5rem;",
    );
    expect(lastRule(`.prose :where(li)${NOT_PROSE}`)).toContain("padding-inline-start: 0;");
  });

  it("spaces images, video, figures, tables, code and rules 24px (--rte-block-gap), media in a figure flush", () => {
    expect(
      lastRule(`.prose :where(img, video, iframe, figure, table, pre, hr)${NOT_PROSE}`),
    ).toContain("margin-block: 1.5rem;");
    expect(lastRule(`.prose :where(figure) > :where(img, video, iframe)${NOT_PROSE}`)).toContain(
      "margin-block: 0;",
    );
  });
});

const ARTICLE: BlogArticle = {
  author: "Corbel Studio",
  blogHandle: "journal",
  blogTitle: "Journal",
  body: "<figure><img src='a.jpg' alt=''><figcaption>Oiled oak</figcaption></figure>",
  excerpt: "",
  handle: "caring-for-solid-wood",
  image: null,
  publishedAt: "2026-03-01T10:00:00Z",
  readingMinutes: 4,
  seo: { description: "", title: "" },
  tags: [],
  title: "Caring for Solid Wood",
};

// Liquid section-blog-article.css: .article-content figcaption, on the body's 1.8 line.
describe("article captions", () => {
  it("set 12px on the 1.8 body line, 12px under the image", () => {
    const html = renderToStaticMarkup(createElement(ArticlePage, { article: ARTICLE }));
    const prose = /<article class="([^"]*prose[^"]*)"/.exec(html)?.[1] ?? "";
    expect(prose).toContain("prose-figcaption:mt-3");
    expect(prose).toContain("prose-figcaption:text-xs");
    expect(prose).toContain("prose-figcaption:leading-[1.8]");
  });
});
