import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  PRODUCT_SUBHEADING,
  RECENTLY_VIEWED_GRID_CLASS,
  RECENTLY_VIEWED_HEADING_CLASS,
  RECENTLY_VIEWED_LIMIT,
  RECENTLY_VIEWED_SECTION_CLASS,
  RECENTLY_VIEWED_STACK_CLASS,
} from "@/components/product-detail/product-section-classes";

const classes = (value: string) => value.split(/\s+/);

// Liquid: templates/product.json recently_viewed (48 / 80), sections/recently-viewed.liquid, section-recently-viewed.css.
describe("recently viewed", () => {
  it("pads 48/80 on desktop, 36/60 from 750px and 24/40 on phones, cancelling the page's 40px gap", () => {
    expect(classes(RECENTLY_VIEWED_SECTION_CLASS)).toEqual(
      expect.arrayContaining([
        "-mt-10",
        "pt-6",
        "pb-10",
        "min-[750px]:pt-9",
        "min-[750px]:pb-15",
        "min-[990px]:pt-12",
        "min-[990px]:pb-20",
      ]),
    );
  });

  it("heads the strip with a centred product-page subheading, 32px (64px from 750px) above the cards", () => {
    expect(RECENTLY_VIEWED_HEADING_CLASS).toContain(PRODUCT_SUBHEADING);
    expect(classes(RECENTLY_VIEWED_HEADING_CLASS)).toEqual(
      expect.arrayContaining(["text-center", "leading-[1.15]"]),
    );
    // The trim's text-box fallback sets the heading's block margins, so the gap is the section's.
    expect(RECENTLY_VIEWED_HEADING_CLASS).not.toMatch(/\bmb-/);
    expect(classes(RECENTLY_VIEWED_STACK_CLASS)).toEqual(["grid", "gap-8", "min-[750px]:gap-16"]);
  });

  it("lays 2, 3 then 4 columns with one-line titles", () => {
    expect(classes(RECENTLY_VIEWED_GRID_CLASS)).toEqual(
      expect.arrayContaining([
        "grid-cols-2",
        "min-[750px]:grid-cols-3",
        "min-[990px]:grid-cols-4",
        "gap-y-10",
        "min-[990px]:gap-y-12",
        "[&_[data-slot=product-card-title]]:truncate",
      ]),
    );
  });

  it("cancels exactly the product page grid's gap", () => {
    const page = readFileSync("app/[locale]/products/[handle]/page.tsx", "utf8");
    expect(page).toContain('<Page className="grid gap-10 pt-0 pb-0">');
    expect(classes(RECENTLY_VIEWED_SECTION_CLASS)).toContain("-mt-10");
  });

  it("shows the template's four products", () => {
    expect(RECENTLY_VIEWED_LIMIT).toBe(4);
  });
});

describe("product description measure", () => {
  it("holds 72ch of Shopify's DM Sans lines (49.5em), not 72ch of next/font's slightly wider build, with pretty wrapping", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync("components/product-detail/product-description.tsx", "utf8");
    expect(source).toContain("max-w-[49.5em]");
    expect(source).toContain("text-pretty");
    expect(source).not.toContain("max-w-[72ch]");
  });
});
