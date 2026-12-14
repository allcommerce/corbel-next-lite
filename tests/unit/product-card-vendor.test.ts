import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { toFeaturedCollectionSection } from "@/lib/shopify/transforms/sections";

const featured = readFileSync(
  join(process.cwd(), "components/sections/featured-collection.tsx"),
  "utf8",
);
const card = readFileSync(join(process.cwd(), "components/product-card/product-card.tsx"), "utf8");

function section(fields: { key: string; value: string }[]) {
  return toFeaturedCollectionSection({
    fields: fields.map((field) => ({ ...field, reference: null, type: "boolean" })),
    handle: "pieces",
    id: "gid://shopify/Metaobject/1",
    type: "corbel_section_featured_collection",
  } as never);
}

describe("featured collection vendor", () => {
  it("follows the field, and shows the vendor while the field is unset", () => {
    expect(section([{ key: "show_vendor", value: "false" }]).showVendor).toBe(false);
    expect(section([{ key: "show_vendor", value: "true" }]).showVendor).toBe(true);
    expect(section([]).showVendor).toBe(true);
  });

  it("reaches the cards, which drop the vendor line when it is off", () => {
    expect(featured).toContain("showVendor={section.showVendor}");
    expect(card).toMatch(/showVendor && product\.vendor \?/);
  });
});
