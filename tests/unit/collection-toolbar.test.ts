import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { SORT_LABELS } from "@/lib/collections";
import { formatShowingCount } from "@/lib/content";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const toolbar = read("components/collections/toolbar.tsx");
const sort = read("components/collections/sort-select.tsx");

describe("browse toolbar", () => {
  it("says how many of the products are shown, as the Liquid toolbar does", () => {
    expect(formatShowingCount(12, 12)).toBe("Showing 12 of 12 products");
    expect(formatShowingCount(24, 1200)).toBe("Showing 24 of 1,200 products");
    expect(formatShowingCount(1, 1)).toBe("Showing 1 of 1 product");
  });

  it("sits on a rule, the count at the start and sort with density at the end", () => {
    expect(toolbar).toContain("border-b border-border pb-3 min-[750px]:pb-4");
    const countAt = toolbar.search(/>\s*\{resultCount\}/);
    const endGroupAt = toolbar.indexOf("ms-auto");
    expect(countAt).toBeGreaterThan(-1);
    expect(endGroupAt).toBeGreaterThan(countAt);
  });

  it("labels sort 'Sort by:' beside a bordered box that shows the current order", () => {
    expect(sort).toContain("Sort by:");
    expect(sort).toContain("<SelectValue");
    expect(sort).toMatch(/border-input[^"]*min-h-11|min-h-11[^"]*border-input/);
    expect(toolbar).toContain("SortSelectFallback");
  });

  it("names the orders as Shopify does", () => {
    expect(SORT_LABELS["best-selling"]).toBe("Best selling");
    expect(SORT_LABELS["price-ascending"]).toBe("Price, low to high");
    expect(sort).toContain("SORT_LABELS");
  });
});
