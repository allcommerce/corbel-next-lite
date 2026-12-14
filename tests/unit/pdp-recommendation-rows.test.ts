import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("product description", () => {
  const description = source("components/product-detail/product-description.tsx");

  it("keeps the last list item's 8px margin, as Liquid's rte resets only the list's own", () => {
    expect(description).toContain("[&_li]:mb-2");
    expect(description).not.toContain("[&_li:last-child]:mb-0");
  });
});

describe("recommendation strips", () => {
  const related = source("components/product/related-products-section.tsx");
  const card = source("components/product-card/product-card.tsx");

  it("reserve a swatch row on cards without swatches", () => {
    expect(card).toContain('data-slot="product-card-swatches"');
    expect(related).toContain(
      "[&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:h-3",
    );
  });

  // A sale price wraps its compare-at under it: two cap-trimmed lines 16px apart. Reserving that inside every card keeps
  // a streamed sale card as tall as its placeholder and the swatch rows level, at the strip's measured height.
  it("reserve a wrapped sale price inside every card, not under the strip", () => {
    expect(related).toContain("[&_[data-slot=product-card-price]]:min-h-[calc(2cap+1rem)]");
    expect(related).not.toContain("pb-[calc(2*(0.7*0.875rem+1rem))]");
    expect(related).not.toContain("min-[1025px]:pb-[calc(0.7*0.875rem+1rem)]");
  });

  it("give the placeholder's price bar the same second line", () => {
    expect(related).toContain(
      "[&_[data-slot=product-card-content]>:nth-child(3)]:mb-[calc(1cap+1rem)]",
    );
  });
});
