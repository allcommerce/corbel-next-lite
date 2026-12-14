import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductInfoOptions } from "@/components/product-detail/product-info";
import type { OptionGroupState } from "@/lib/product/types";

const section = readFileSync("components/product-detail/product-detail-section.tsx", "utf8");

const value = (name: string, selected: boolean, color?: string) => ({
  available: true,
  crossProduct: false,
  exists: true,
  href: `/products/sofa?v=${name}`,
  name,
  selected,
  swatch: color ? { color } : undefined,
});

const CONFIGURATION: OptionGroupState = {
  name: "Configuration",
  values: [value("2-seat", true), value("3-seat", false)],
};
const UPHOLSTERY: OptionGroupState = {
  name: "Upholstery",
  values: [value("Oat linen", true, "#e1d6c0"), value("Stone linen", false, "#cfc6b6")],
};
const SIZE: OptionGroupState = { name: "Size", values: [value("S", true), value("M", false)] };

/** The class attribute of each top-level option group, in order. */
function groupClasses(html: string): string[] {
  const inner =
    /data-slot="product-info-options"[^>]*><div class="([^"]*)">([\s\S]*)<\/div><\/div>$/.exec(
      html,
    );
  if (!inner) return [];
  const groups: string[] = [];
  let depth = 0;
  for (const tag of inner[2].matchAll(/<(\/?)div( class="([^"]*)")?[^>]*>/g)) {
    if (tag[1]) depth--;
    else {
      if (depth === 0) groups.push(tag[3] ?? "");
      depth++;
    }
  }
  return [inner[1], ...groups];
}

// Liquid's product info: a colour or size group (.variant-group) keeps --product-info-space-xl (24px) under it,
// any other picker (.variant-picker) --product-info-space-md (16px).
describe("product page option groups", () => {
  it("leave 16px under a button picker and 24px under a swatch or size group", () => {
    const html = renderToStaticMarkup(
      createElement(ProductInfoOptions, {
        options: [CONFIGURATION, UPHOLSTERY, SIZE],
        productPage: true,
      }),
    );
    const [list, configuration, upholstery, size] = groupClasses(html);
    expect(list).toBe("grid gap-4");
    expect(configuration).not.toContain("pb-2");
    expect(upholstery).toContain("pb-2");
    expect(size).toContain("pb-2");
  });

  it("keep 24px between every group off the product page", () => {
    const html = renderToStaticMarkup(
      createElement(ProductInfoOptions, { options: [CONFIGURATION, UPHOLSTERY] }),
    );
    const [list, configuration, upholstery] = groupClasses(html);
    expect(list).toBe("grid gap-6");
    expect(configuration).not.toContain("pb-2");
    expect(upholstery).not.toContain("pb-2");
  });

  it("put the buy block 16px under the options, in the resolved info and its fallback", () => {
    expect(section.match(/<div className=\{PDP_OPTIONS_BUY_CLASS\}>/g)).toHaveLength(2);
    expect(section).toMatch(/const PDP_OPTIONS_BUY_CLASS = "grid gap-4";/);
    expect(section.match(/productPage\b/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
