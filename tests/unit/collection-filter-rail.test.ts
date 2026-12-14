import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const layout = read("components/collections/collection-layout.tsx");
const page = read("components/collections/collection-page.tsx");

const openingTag = (source: string, slot: string) => {
  const at = source.indexOf(`data-slot="${slot}"`);
  return source.slice(source.lastIndexOf("<", at), source.indexOf(">", at));
};

describe("collection filter column", () => {
  it("splits the content into the 260px filter column and the grid from 990px", () => {
    expect(layout).toContain("min-[990px]:grid-cols-[260px_minmax(0,1fr)]");
    expect(layout).toContain('data-filter-column="start"');
    const column = openingTag(layout, "filter-column");
    expect(column).toContain("hidden");
    expect(column).toContain("min-[990px]:flex");
  });

  it("titles the column and names it by that title", () => {
    expect(layout).toContain('aria-labelledby="filter-column-title"');
    expect(layout).toContain('id="filter-column-title"');
  });

  it("keeps the collection grid rail-free, with the toolbar above it", () => {
    expect(page).not.toContain("CollectionLayout");
    const toolbarAt = page.indexOf("<BrowseBodyToolbar");
    const areaAt = page.indexOf("<BrowseArea", toolbarAt);
    expect(toolbarAt).toBeGreaterThan(-1);
    expect(areaAt).toBeGreaterThan(toolbarAt);
  });
});
