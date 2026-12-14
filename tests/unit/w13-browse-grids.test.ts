import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

const PACKAGE_FILES = [
  "components/collections/infinite-product-grid.tsx",
  "components/collections/browse.tsx",
  "components/collections/toolbar.tsx",
  "components/collections/collection-page.tsx",
  "app/[locale]/search/page.tsx",
  "components/search/search-content-list.tsx",
];

const GRID_FILES = [
  "components/collections/infinite-product-grid.tsx",
  "components/collections/browse.tsx",
  "components/collections/toolbar.tsx",
  "app/[locale]/search/page.tsx",
];

// Liquid switches browse layouts at 750 and 990 (component-collection.css, component-search.css), not at 640/768/1024.
describe("browse grid breakpoints", () => {
  it("goes to 3 columns at 750px, not at 640px", () => {
    for (const file of GRID_FILES) {
      const source = read(file);
      expect(source, file).not.toContain("sm:grid-cols-3");
      expect(source, file).toContain("min-[750px]:grid-cols-3");
    }
  });

  it("gives the rail-free collection 4 columns from 750px and search 4 only from 990px", () => {
    const css = read("app/corbel-theme.css");
    const tablet = css.indexOf('@media (min-width: 750px) {\n  [data-wide-grid="collection"]');
    const desktop = css.indexOf("@media (min-width: 990px) {\n  [data-browse-grid]");
    expect(tablet).toBeGreaterThan(-1);
    // Before the 990px block, so the shopper's density choice there still wins.
    expect(tablet).toBeLessThan(desktop);
    expect(css.slice(tablet, desktop)).toContain(
      '[data-wide-grid="collection"] [data-browse-grid] {\n    grid-template-columns: repeat(4, minmax(0, 1fr));',
    );
    expect(read("components/collections/collection-page.tsx")).toContain(
      'data-wide-grid="collection"',
    );
    expect(read("app/[locale]/search/page.tsx")).toContain(
      '<section className="grid gap-5" data-wide-grid="search">',
    );
  });

  it("gives the search shell's skeleton the All tab's grid, so 990-1279 streams in at 4 columns", () => {
    const page = read("app/[locale]/search/page.tsx");
    const shell = page.slice(
      page.indexOf("{/* In the static shell: All"),
      page.indexOf("<BrowseResultsFallback />"),
    );
    expect(page).toMatch(
      /<div className="grid gap-5" data-wide-grid="search">\s*\{\/\* In the static shell: All/,
    );
    expect(shell).toContain("Skeleton");
  });

  it("lays search articles out 2-up from 750px and 3-up from 990px", () => {
    const list = read("components/search/search-content-list.tsx");
    expect(list).toContain(
      "grid gap-6 min-[750px]:grid-cols-2 min-[990px]:grid-cols-3 min-[990px]:gap-x-6 min-[990px]:gap-y-8",
    );
  });
});

// component-collection.css: the grid sits 32px under the toolbar's rule from 750px (.collection-main), 12px on phones.
describe("toolbar to grid gap", () => {
  it("is 12px on phones and 32px from 750px", () => {
    const source = read("components/collections/collection-page.tsx");
    expect(source).toContain("grid content-start gap-5 pt-3 min-[750px]:pt-8");
    expect(source).not.toContain("sm:pt-4");
  });

  it("keeps the phone toolbar (short count under the rule) until 750px", () => {
    const toolbar = read("components/collections/toolbar.tsx");
    expect(toolbar).toContain("border-b border-border pb-3 min-[750px]:pb-4");
    expect(toolbar).toContain("text-muted-foreground min-[750px]:block");
    expect(toolbar).toContain("text-muted-foreground min-[750px]:hidden");
  });

  // Tailwind v4 can emit a named rem breakpoint after an arbitrary px one, so `sm:x` beats `min-[990px]:x`.
  it("never mixes a named breakpoint with a px one on the same utility", () => {
    for (const file of PACKAGE_FILES) {
      for (const literal of read(file).match(/"[^"\n]*"|`[^`]*`/g) ?? []) {
        const tokens = literal.slice(1, -1).split(/\s+/);
        const named = tokens.filter((token) => /^(sm|md|lg|xl|2xl):/.test(token));
        const px = tokens.filter((token) => /^min-\[\d+px\]:/.test(token));
        if (named.length === 0 || px.length === 0) continue;
        const utility = (token: string) =>
          token.slice(token.indexOf(":") + 1).replace(/-[^-]+$/, "");
        const shared = named.filter((token) =>
          px.some((other) => utility(other) === utility(token)),
        );
        expect(shared, `${file}: ${literal}`).toEqual([]);
      }
    }
  });
});

// Toolbar labels set in the fallback face are wider until DM Sans loads; as an auto grid track the browse block grew with them and the cards narrowed back once it swapped (seating at 768, CLS 0.004).
describe("browse block width", () => {
  it("never grows past the page column, streamed or as the fallback", () => {
    const page = read("components/collections/collection-page.tsx");
    expect(page.match(/<div className="min-w-0">\s*<BrowseBodyToolbar/g)).toHaveLength(1);
    expect(page.match(/<div className="min-w-0">\s*<BrowseToolbarFallback/g)).toHaveLength(1);
    expect(page).not.toMatch(/<div>\s*<Browse(Body)?Toolbar/);
  });

  // component-collection.css 750–989px: .collection-toolbar__left is flex 0 1 auto, so the count gives way before the row overflows.
  it("lets the tablet toolbar's count give way instead of overflowing the row", () => {
    const toolbar = read("components/collections/toolbar.tsx");
    expect(toolbar).toContain(
      'className="flex min-w-0 items-center gap-2 min-[750px]:gap-3 min-[990px]:gap-6"',
    );
    expect(toolbar).toContain(
      "hidden min-w-0 truncate text-sm text-muted-foreground min-[750px]:block min-[990px]:min-w-44",
    );
  });
});
