import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

// Liquid's shared .pagination pads 32px over and under the pager, at every width.
describe("pagination", () => {
  it("pads the collections and search pager 32px over and under", () => {
    expect(source("components/collections/collections-pagination.tsx")).toContain(
      '<nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-8">',
    );
  });

  it("pads the journal pager 32px over and under", () => {
    expect(source("components/blog/blog-index.tsx")).toContain(
      '<nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-8">',
    );
  });

  // The Liquid demo: results without a pager (mirror, oak pages) end 80px over the footer, the page's own padding.
  it("ends search results flush on the page padding, the pager's own 32px included, as Liquid", () => {
    const page = source("app/[locale]/search/page.tsx");
    expect(page).toContain('<div className="grid gap-12 empty:hidden">');
    expect(page).not.toMatch(/grid gap-12 pb-12/);
  });

  it("ends the journal at its 64px section padding, scaled to 48px on tablets and 32px on phones", () => {
    const blog = source("components/blog/blog-index.tsx");
    expect(blog).not.toContain('className="pb-16"');
    expect(blog.match(/"pb-8 min-\[750px\]:pb-12 min-\[990px\]:pb-16"/g)).toHaveLength(2);
  });

  // Liquid component-collection.css .collection-page: the section's own 80px bottom padding from 750px, half on phones.
  it("ends a collection at Liquid's 80px, 40px on phones, in the skeleton too", () => {
    const page = source("components/collections/collection-page.tsx");
    expect(page).toContain('<Page className="pt-0 pb-10 min-[750px]:pb-20">');
    expect(page).toContain(
      '<Page aria-busy="true" className="pt-0 pb-10 min-[750px]:pb-20" data-route-skeleton>',
    );
  });

  it("ends the collections list at Liquid's section padding: 32px on phones, 48px on tablets, 64px", () => {
    expect(source("app/[locale]/collections/page.tsx")).toContain(
      '<Page className="pt-0 pb-8 min-[750px]:pb-12 min-[990px]:pb-16">',
    );
  });
});
