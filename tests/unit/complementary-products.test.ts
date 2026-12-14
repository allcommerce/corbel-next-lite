import { describe, expect, it } from "vitest";

import {
  COMPLEMENTARY_GRID_CLASS,
  COMPLEMENTARY_HEADING_CLASS,
  COMPLEMENTARY_SECTION_CLASS,
  PRODUCT_SUBHEADING,
} from "@/components/product-detail/product-section-classes";
import { SECTION_HEADING } from "@/components/sections/section-styles";

const classes = (value: string) => value.split(/\s+/);

// Liquid: `.template-product .section-header__heading` and `.complementary .container` / `.comp-grid`.
describe("Complete the room", () => {
  it("sets its heading in the product page's subheading size, not the home sections' size", () => {
    expect(COMPLEMENTARY_HEADING_CLASS).toContain(PRODUCT_SUBHEADING);
    expect(COMPLEMENTARY_HEADING_CLASS).not.toContain(SECTION_HEADING);
    expect(classes(COMPLEMENTARY_HEADING_CLASS)).toContain("leading-[1.15]");
  });

  // The Liquid demo oak-coffee-table at 1440: the heading is 28.8px tall (cap top to line bottom), the header 28.8px.
  it("trims only the heading's top, since the view-all link is the header's last child", () => {
    expect(classes(COMPLEMENTARY_HEADING_CLASS)).toContain("[text-box:trim-start_cap_alphabetic]");
    expect(classes(COMPLEMENTARY_HEADING_CLASS)).not.toContain(
      "[text-box:trim-both_cap_alphabetic]",
    );
    expect(classes(COMPLEMENTARY_HEADING_CLASS)).toContain(
      "not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1lh)/2)]",
    );
  });

  it("pads 48px on phones and 80px from 641px", () => {
    expect(classes(COMPLEMENTARY_SECTION_CLASS)).toEqual(
      expect.arrayContaining(["py-12", "min-[641px]:py-20"]),
    );
  });

  it("lays cards on comp-grid: two columns to 1024px, then four; a two-line title row, one price line", () => {
    expect(classes(COMPLEMENTARY_GRID_CLASS)).toEqual(
      expect.arrayContaining([
        "grid-cols-2",
        "min-[1025px]:grid-cols-4",
        "gap-x-3",
        "gap-y-10",
        "min-[641px]:gap-x-5",
        "min-[641px]:gap-y-12",
      ]),
    );
    expect(COMPLEMENTARY_GRID_CLASS).toContain(
      "[&_[data-slot=product-card-title]]:min-h-[calc(1lh+1cap+0.6em)]",
    );
    expect(COMPLEMENTARY_GRID_CLASS).not.toContain("[&_[data-slot=product-card-price]]:min-h-");
  });
});
