import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { BROWSE_GRID_GAP } from "@/components/collections/browse-grid";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid component-snippets.css: in a product grid each card is `grid-row: span 6; grid-template-rows: subgrid`,
// with vendor, title, price, rating and swatches pinned to rows 1-5 of its info, so prices line up across a row.
describe("product card rows", () => {
  const theme = read("app/corbel-theme.css");
  const rules = theme.slice(theme.indexOf("@supports (grid-template-rows: subgrid)"));

  it("span six grid rows as a subgrid, outside the list view", () => {
    expect(rules).toContain(':root:not([data-grid-cols="list"]) [data-card-rows] {');
    expect(rules).toMatch(
      /& > :is\(\[data-slot="product-card"\], \[data-slot="product-card-skeleton"\]\) \{\s*display: grid;\s*grid-row: span 6;\s*grid-template-rows: subgrid;\s*row-gap: 0;/,
    );
    expect(rules).toMatch(
      /& \[data-slot="product-card-content"\] \{\s*display: grid;\s*grid-row: span 5;\s*grid-template-rows: subgrid;/,
    );
  });

  it("move the grid's row gap under each card", () => {
    expect(rules).toMatch(/margin-block-end: calc\(var\(--card-row-gap\) \* -1\);\s*row-gap: 0;/);
    expect(rules).toMatch(/& > \* \{\s*margin-block-end: var\(--card-row-gap\);/);
    expect(BROWSE_GRID_GAP).toContain("gap-y-(--card-row-gap) [--card-row-gap:2.5rem]");
    expect(BROWSE_GRID_GAP).toContain("min-[750px]:[--card-row-gap:3rem]");
  });

  it("pin vendor, title, price and swatches to their rows, in the skeleton too", () => {
    const parts = read("components/product-card/components.tsx");
    expect(parts).toMatch(/data-card-row="1"\s+data-slot="product-card-vendor"/);
    expect(parts).toMatch(/data-card-row="2"\s+data-slot="product-card-title"/);
    expect(parts).toContain('data-card-row="3" data-slot="product-card-price"');
    expect(parts).toContain('<SkeletonLine className="w-3/4 text-sm" row="2" />');
    expect(read("components/product-card/product-card.tsx")).toMatch(
      /data-card-row="5"\s+data-slot="product-card-swatches"/,
    );
    for (const [row, pad] of [
      ["1", "padding-block-end: 1rem"],
      ["3", "padding-block-start: 1rem"],
      ["5", "padding-block-start: 1rem"],
    ]) {
      expect(rules).toMatch(new RegExp(String.raw`\[data-card-row="${row}"\] \{[^}]*${pad}`));
    }
  });

  it("apply to the collection, search and featured product grids", () => {
    expect(read("components/collections/infinite-product-grid.tsx")).toMatch(
      /data-browse-grid=\{[^}]+\}\s+data-card-rows/,
    );
    expect(read("components/product/products-grid.tsx")).toContain(
      "data-card-rows={browseGrid || undefined}",
    );
    const featured = read("components/sections/featured-collection.tsx");
    expect(featured.match(/data-card-rows/g)).toHaveLength(2);
    expect(featured).toContain("<Fragment key={product.id}>{card(product)}</Fragment>");
  });

  it("balance the title, as Liquid's h3 does", () => {
    expect(read("components/product-card/components.tsx")).toContain(
      "text-balance text-foreground wrap-anywhere",
    );
  });
});

// An overflow-hidden card is a scroll container: focusing the quick add bar (translated 8px down) scrolled it 6px
// and the card stayed shifted. overflow-clip clips without scrolling.
describe("product card frame", () => {
  it("clips its overflow without becoming a scroll container", () => {
    const parts = read("components/product-card/components.tsx");
    expect(parts).toContain('"group/card relative flex flex-col h-full overflow-clip"');
  });
});

// Liquid's count is an inline span in a 16px body-text line (section-commerce.css .collection-card__count).
describe("shop by room caption", () => {
  it("sets the count in a body-text line box", () => {
    expect(read("components/sections/collection-grid.tsx")).toMatch(
      /<span className="block">\s*<span className="text-xs leading-\(--body-line-height\) tracking-\[0\.04em\]">/,
    );
  });
});
