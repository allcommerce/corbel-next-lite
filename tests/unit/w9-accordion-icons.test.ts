import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid draws its +/− from 1.5px bars at calc(50% - 1px): a bar centred with translate(-50%) lands on a half
// pixel and blurs, and an upright bar turned flat doubles the minus.
describe("accordion plus and minus", () => {
  it("draws the footer column toggle as Liquid's 14px cross, its upright bar folding away when open", () => {
    const footer = read("components/footer/index.tsx");
    expect(footer).not.toMatch(/<(PlusIcon|MinusIcon)\b/);
    expect(footer).toContain(
      "relative size-3.5 shrink-0 opacity-85 before:absolute before:top-[calc(50%-1px)] before:left-0 before:h-[1.5px] before:w-3.5 before:bg-foreground after:absolute after:top-0 after:left-[calc(50%-1px)] after:h-3.5 after:w-[1.5px] after:bg-foreground",
    );
    expect(footer).toContain("group-open/column:after:scale-y-0");
  });

  it("sets the PDP tab bars on whole pixels and fades the upright bar when open", () => {
    const tabs = read("components/product-detail/product-detail-tabs.tsx");
    expect(tabs).not.toMatch(/translate-[xy]-1\/2/);
    expect(tabs).toContain("before:top-[calc(50%-1px)]");
    expect(tabs).toContain("after:left-[calc(50%-1px)]");
    expect(tabs).toContain("group-data-[panel-open]/trigger:after:rotate-90");
    expect(tabs).toContain("group-data-[panel-open]/trigger:after:opacity-0");
  });
});
