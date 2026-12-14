import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { browseResultKey, shownProductCount } from "@/lib/collections";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("shown product count", () => {
  it("keys a result by its source and search, as the grid that renders it", () => {
    expect(
      browseResultKey({
        dataSearch: "?sort_by=price-ascending",
        source: { collection: "seating", type: "collection" },
      }),
    ).toBe('{"collection":"seating","type":"collection"}??sort_by=price-ascending');
  });

  it("follows the products the grid has loaded for the same result", () => {
    expect(shownProductCount(24, "a", { count: 48, key: "a" })).toBe(48);
  });

  it("keeps the first page's count until the grid for this result reports", () => {
    expect(shownProductCount(24, "a", null)).toBe(24);
    expect(shownProductCount(24, "a", { count: 72, key: "b" })).toBe(24);
  });

  it("is published by the grid and read by the toolbar count", () => {
    expect(read("components/collections/infinite-product-grid.tsx")).toContain(
      "usePublishLoadedCount(",
    );
    expect(read("components/collections/browse.tsx")).toContain("<BrowseShownCount");
  });
});
