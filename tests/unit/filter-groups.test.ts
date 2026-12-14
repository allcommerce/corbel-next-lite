import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(
  join(process.cwd(), "components/collections/filters-client.tsx"),
  "utf8",
);
const body = (name: string) => {
  const at = source.indexOf(`function ${name}(`);
  return source.slice(at, source.indexOf("\n}\n", at));
};

// Liquid's facet-filter-group: a collapsible group per filter, ruled apart, with a checkbox and a count per value.
describe("filter groups", () => {
  it("are open disclosure groups headed in small capitals, ruled apart", () => {
    const section = body("FilterSection");
    expect(section).toContain("<details");
    expect(section).toContain("open");
    expect(section).toContain("border-b");
    expect(section).toContain("last:border-b-0");
    expect(section).toContain("tracking-[0.1em]");
    expect(section).toContain("uppercase");
    expect(section).toContain("[[open]>summary>&]:rotate-180");
  });

  it("show each value as a checkbox, its label, and the count at the end", () => {
    const option = body("FilterOption");
    expect(option).toContain('data-slot="filter-checkbox"');
    expect(option).toContain("ms-auto");
    expect(option).toContain("text-foreground");
  });
});

// Liquid's component-collection.css .filter-option and facet-filter-options.liquid: rows 4px top and bottom at the body's
// leading, 8px apart; the first 8 values, then a "Show more (n)" toggle; swatch values in the same one-column rows.
describe("filter values", () => {
  const option = body("FilterOption");
  const values = body("FilterValues");

  it("draw each row at Liquid's padding and leading, with no taller minimum", () => {
    expect(option).toContain("py-1");
    expect(option).toContain("leading-[1.6]");
    expect(option).not.toContain("min-h-8");
  });

  it("stand 8px apart in one column, swatch values too", () => {
    expect(values).toMatch(/flex flex-col gap-2/);
    expect(source).not.toContain("grid grid-cols-2 gap-x-2.5");
    expect(source).not.toMatch(/"flex flex-col gap-1"/);
  });

  it("fold after the eighth value behind a Show more (n) toggle", () => {
    expect(source).toMatch(/const FILTER_VALUES_SHOWN = 8;/);
    expect(values).toContain("aria-expanded={open}");
    expect(values).toContain("aria-controls={moreId}");
    expect(values).toContain("`Show more (${folded.length})`");
    expect(values).toContain('"Show less"');
    expect(values).toContain("min-h-11");
    expect(values).toContain("underline");
  });

  it("open the fold when a folded value is applied", () => {
    expect(values).toMatch(/folded\.some\(/);
  });

  // facet-show-more.js flips aria-expanded on every click, so Show less folds a list that opened for an applied value.
  it("let Show less fold a list that opened for an applied value", () => {
    expect(values).toMatch(/expanded \?\? folded\.some\(/);
    expect(values).toContain("setExpanded(!open)");
  });

  it("draw a swatch value as a 24px dot beside its label, the count at the end", () => {
    const swatch = body("FilterSwatchOption");
    expect(swatch).toContain('className="size-6 after:inset-ring-input"');
    expect(swatch).toContain("ms-auto");
    expect(swatch).toContain("py-1");
    expect(swatch).toContain("leading-[1.6]");
    expect(swatch).not.toContain("min-h-11");
  });

  it("give drawer rows Liquid's 44px touch height", () => {
    const sheet = body("FilterSheet");
    expect(sheet).toContain("[&_[data-slot=filter-option]]:min-h-11");
    expect(sheet).toContain("[&_[data-slot=filter-option]]:py-2");
    expect(option).toContain('data-slot="filter-option"');
    expect(body("FilterSwatchOption")).toContain('data-slot="filter-option"');
  });
});
