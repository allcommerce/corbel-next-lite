import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SECTION_HEADING } from "@/components/sections/section-styles";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid base.css: `p { text-wrap: pretty }` and `:where(h1, h2, h3) { text-wrap: balance }`. The storefront has no
// global element rules, so the typography primitives carry them.
describe("Liquid text wrapping", () => {
  it("balances page and section titles", () => {
    expect(SECTION_HEADING).toContain("text-balance");
    expect(read("components/content/page-header.tsx")).toMatch(/<h1 className="[^"]*text-balance/);
    expect(read("components/product-detail/product-detail-section.tsx")).toMatch(
      /PDP_TITLE_CLASS =\s*"[^"]*text-balance/,
    );
  });

  it("sets rich-text paragraphs pretty and its h1 to h3 balanced", () => {
    const prose = read("components/ui/prose.tsx");
    for (const utility of [
      "prose-p:text-pretty",
      "prose-h1:text-balance",
      "prose-h2:text-balance",
      "prose-h3:text-balance",
    ]) {
      expect(prose).toContain(utility);
    }
  });

  it("sets the hero body as a pretty paragraph, not a balanced one", () => {
    const hero = read("components/sections/hero-slideshow.tsx");
    expect(hero).toContain('<p className="max-w-130 text-sm leading-[1.65] text-pretty ');
    expect(hero).not.toMatch(/<p className="[^"]*text-balance/);
  });
});
