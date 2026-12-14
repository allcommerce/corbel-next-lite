import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");
// Tailwind's md:/lg: (768/1024) never match Liquid's 750/990/1025 switches.
const STEPPED = /(^|[\s"`])(md|lg):/m;

describe("journal at tablet widths (section-blog-article.css:1050-1101)", () => {
  const source = read("components/blog/blog-index.tsx");

  it("lays the grid out in 2 columns from 750px and 3 from 990px", () => {
    expect(source).toContain("min-[750px]:grid-cols-2 min-[990px]:grid-cols-3");
  });

  // The max-width 1024px override (section-blog-article.css:1143) holds 32px through 1024px.
  it("splits the featured card 60/40 from 750px with 32px, then 48/40 padding from 1025px", () => {
    expect(source).toContain("min-[750px]:grid-cols-[1.5fr_1fr]");
    expect(source).toContain("min-[750px]:p-8 min-[1025px]:px-10 min-[1025px]:py-12");
  });

  it("keeps the tag filter Liquid's blog template enables", () => {
    expect(source).toContain('aria-label="Filter by tag"');
  });

  it("uses no Tailwind md:/lg: switch", () => {
    expect(source).not.toMatch(STEPPED);
  });
});

describe("article rhythm is fluid (base.css:64-77)", () => {
  const BLOCK = "gap-[clamp(1.5rem,calc(1.5rem+(100vw-390px)*16/810),2.5rem)]";
  const SECTION = "clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)";

  it("ramps --content-block-gap and --content-section-gap between 390 and 1200px", () => {
    const page = read("components/blog/article-page.tsx");
    expect(page).toContain(`const BLOCK_GAP = "${BLOCK}"`);
    expect(page).toContain(`const SECTION_GAP = "gap-[${SECTION}]"`);
  });

  it("parts the article from Related by the section gap plus the scaled 64px section padding", () => {
    const page = read("components/blog/article-page.tsx");
    for (const [variant, pad] of [
      ["", "2rem"],
      ["min-[750px]:", "3rem"],
      ["min-[990px]:", "4rem"],
    ]) {
      expect(page).toContain(`${variant}gap-[calc(${SECTION}+${pad})]`);
    }
  });

  it("pads the meta bar by --stack-gap-6 and gaps it by 20px", () => {
    const page = read("components/blog/article-page.tsx");
    // .article-meta gap: var(--space-5) on both axes, so a phone's wrapped tag row sits 20px under the byline.
    expect(page).toContain(
      "flex flex-wrap items-center gap-5 border-b border-border pb-[clamp(0.875rem,calc(0.875rem+(100vw-390px)*10/810),1.5rem)]",
    );
    expect(page).not.toMatch(STEPPED);
  });

  it("opens Related articles by the section ramp and keeps 48px above the nav", () => {
    const more = read("components/blog/article-more.tsx");
    expect(more).toContain(`pt-[${SECTION}]`);
    // The carousel's 48px bottom margin collapses through .blog-related's 28→48px ramp: Liquid measures 48px from the
    // carousel to the nav at 390, 768 and 990 alike.
    expect(more).toContain('<Container className="grid gap-12">');
  });
});

describe("small tablet items", () => {
  it("pads the 404 by 96px from 990px (section-padding-scale 1)", () => {
    const source = read("components/not-found/not-found-content.tsx");
    expect(source).toContain("pb-12 min-[750px]:pb-18 min-[990px]:pb-24");
  });
});
