import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("Liquid typography details", () => {
  // component-search.css: the group title is a heading at line-height 1.2.
  it("sets search group labels at line-height 1.2", () => {
    const label =
      "text-xs leading-[1.2] font-semibold tracking-[0.1em] text-muted-foreground uppercase";
    expect(read("app/[locale]/search/page.tsx")).toContain(label);
    expect(read("components/search/search-content-list.tsx")).toContain(label);
  });

  // section-blog-article.css: the related heading sits --stack-gap-10 above the cards, 24px at 390 to 40px at 1200.
  it("ramps the related articles heading gap from 24px to 40px", () => {
    expect(read("components/blog/article-more.tsx")).toContain(
      "grid gap-[clamp(1.5rem,calc(1.5rem+(100vw-390px)*16/810),2.5rem)] border-t",
    );
  });

  // Liquid .price sets no letter-spacing; the text-2xl token carries -0.005em.
  it("sets the PDP price at normal tracking", () => {
    const price = read("components/product-detail/product-price.tsx");
    expect(price).toContain('"font-medium tracking-normal text-foreground"');
    expect(price).toContain('const PAGE_PRICE_CLASS = "text-2xl leading-[1.2]";');
  });
});
