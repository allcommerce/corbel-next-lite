import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

// component-collection.css ≤749px: the toolbar's 12px under its controls, the count row's 12px under the rule, and
// the grid 12px under the count; the grid starts where it did.
describe("phone toolbar rule spacing", () => {
  it("sits the rule 12px under the controls and the count 12px under the rule", () => {
    const toolbar = read("components/collections/toolbar.tsx");
    expect(toolbar).toContain("border-b border-border pb-3 min-[750px]:pb-4");
    // Liquid's count line is 12px at the body's 1.6: 19.2px; a 20px box put the grid 0.8px low.
    expect(toolbar).toContain("box-content h-[1.2rem] pt-3 text-end text-xs leading-[1.6]");
  });

  it("starts the grid 12px under the count", () => {
    expect(read("components/collections/collection-page.tsx")).toContain(
      "grid content-start gap-5 pt-3 min-[750px]:pt-8",
    );
  });
});
