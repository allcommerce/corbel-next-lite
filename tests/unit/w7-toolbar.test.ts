import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { FILTER_TOGGLE_CLASS_NAME } from "@/components/collections/filter-toggle";

const read = (path: string) => readFileSync(path, "utf8");

describe("collection toolbar on phones", () => {
  // Liquid component-collection.css @media (max-width: 749px): .filter-toggle takes --scheme-field-border.
  it("outlines the filter and category icon buttons with the field border", () => {
    expect(FILTER_TOGGLE_CLASS_NAME).toContain("max-[750px]:border-input");
  });

  // Liquid's .sort-bar__value chevron is drawn in #6B6B6B at full strength.
  it("draws the sort chevron in the muted text colour, not faded", () => {
    const sort = read("components/collections/sort-select.tsx");
    expect(sort).toContain('const SORT_CHEVRON_CLASS_NAME = "[&_svg]:opacity-100";');
    expect(sort).toContain("className={cn(SORT_BOX_CLASS_NAME, SORT_CHEVRON_CLASS_NAME)}");
    expect(sort).not.toContain("text-muted-foreground opacity-50");
  });
});
