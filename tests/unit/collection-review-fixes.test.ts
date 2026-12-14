import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const sort = read("components/collections/sort-select.tsx");

describe("sort select", () => {
  it("names its box with ids unique to each instance", () => {
    expect(sort).not.toContain('"browse-sort-label"');
    expect(sort).not.toContain('"browse-sort-value"');
    expect(sort).toContain("useId()");
  });
});

// Tailwind's max-[Npx] is `width < N`, so max-[749px] left 749px in neither the phone nor the tablet styles.
describe("toolbar breakpoints", () => {
  it("meet the min-[750px] and min-[990px] styles with no gap between", () => {
    for (const file of [
      "components/collections/collection-browse-provider.tsx",
      "components/collections/filter-toggle.ts",
      "components/collections/sort-select.tsx",
      "components/collections/toolbar.tsx",
    ]) {
      const source = read(file);
      expect(source, file).not.toMatch(/max-\[(749|989)px\]/);
    }
  });
});
