import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const page = readFileSync(
  join(process.cwd(), "components/collections/collection-page.tsx"),
  "utf8",
);

// Liquid's collection header leaves the page-header gap less the toolbar's own 16px lead: 32px at 990px, 24px, 20px.
describe("collection header to toolbar", () => {
  it("keeps 32px over the toolbar's controls from 990px", () => {
    expect(page).toContain(
      '<header className="grid gap-6 pb-5 min-[750px]:pb-6 min-[990px]:pb-8">',
    );
  });

  it("pads the breadcrumb 24px over a collection hero, as Liquid's .breadcrumb", () => {
    expect(page).toContain('const BREADCRUMB_ROW_CLASS_NAME = "mb-6";');
  });

  it("opens the toolbar 16px under a collection hero at every width", () => {
    expect(page).toContain('collection.image ? "mt-4" : undefined');
  });
});
