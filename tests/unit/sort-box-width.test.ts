import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const source = readFileSync("components/collections/sort-select.tsx", "utf8");
const boxClass = /const SORT_BOX_CLASS_NAME =\s*"([^"]+)"/.exec(source)?.[1] ?? "";

// The Liquid demo at 1440: "Relevance" 115px, "Best selling" 123px, "Alphabetically, A-Z" 171px; Next measured the same.
describe("sort box width", () => {
  it("fits its value from 750px, as Liquid's .sort-bar__value", () => {
    expect(boxClass).toContain("min-[750px]:w-auto");
    expect(boxClass).not.toMatch(/min-\[750px\]:w-\d/);
  });

  it("leaves 32px after the value: 12px edge, 16px chevron, 4px gap", () => {
    expect(boxClass.split(" ")).toEqual(expect.arrayContaining(["pe-3", "gap-1", "ps-4"]));
    // Liquid's tablet/phone rule pads the value 12px (the Liquid demo 390 and 800: text 13px in from the edge).
    expect(boxClass.split(" ")).toContain("max-[990px]:ps-3");
  });

  it("keeps a fixed width only on the skeleton, which has no value", () => {
    expect(source.replace(/\s+/g, " ")).toContain(
      'SORT_BOX_CLASS_NAME, "flex items-center justify-between border min-[750px]:w-34"',
    );
  });
});
