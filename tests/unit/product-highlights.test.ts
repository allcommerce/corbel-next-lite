import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductHighlights } from "@/components/product-detail/product-highlights";
import { PRODUCT_FRAGMENT } from "@/lib/shopify/fragments/product";
import { transformHighlights } from "@/lib/shopify/transforms/product";

describe("product highlights", () => {
  it("reads the product.highlights metafield", () => {
    expect(String(PRODUCT_FRAGMENT)).toContain(
      'highlights: metafield(namespace: "product", key: "highlights")',
    );
  });

  it("parses a JSON string list, trimming and dropping blanks", () => {
    expect(transformHighlights('["  Solid oak top and legs ", "", "Hand-finished edges"]')).toEqual(
      ["Solid oak top and legs", "Hand-finished edges"],
    );
  });

  it("returns no highlights for missing, malformed or non-list values", () => {
    expect(transformHighlights(undefined)).toEqual([]);
    expect(transformHighlights(null)).toEqual([]);
    expect(transformHighlights("")).toEqual([]);
    expect(transformHighlights("not json")).toEqual([]);
    expect(transformHighlights('{"a":"b"}')).toEqual([]);
    expect(transformHighlights('[1, null, "Oiled"]')).toEqual(["Oiled"]);
  });

  it("renders nothing for product details cached before the field existed", () => {
    expect(renderToStaticMarkup(createElement(ProductHighlights, { items: undefined }))).toBe("");
  });

  it("renders nothing, not even a wrapper, when empty", () => {
    expect(renderToStaticMarkup(createElement(ProductHighlights, { items: [] }))).toBe("");
  });

  it("renders one checked, escaped item per highlight", () => {
    const html = renderToStaticMarkup(
      createElement(ProductHighlights, { items: ["Solid oak", "<b>Oiled</b>"] }),
    );
    expect(html).toMatch(/^<ul [^>]*role="list"/);
    expect(html.match(/<li /g)).toHaveLength(2);
    expect(html.match(/<svg aria-hidden="true"/g)).toHaveLength(2);
    expect(html).toContain("&lt;b&gt;Oiled&lt;/b&gt;");
  });

  it("sits between the SKU and the options in both the fallback and the resolved info", () => {
    const section = readFileSync("components/product-detail/product-detail-section.tsx", "utf8");
    const resolved = section.indexOf("<VariantSku");
    const fallbackSku = section.indexOf("<span>{defaultVariant.sku}</span>");
    const uses = [...section.matchAll(/<ProductHighlights items=\{product\.highlights\} \/>/g)].map(
      (match) => match.index,
    );
    expect(uses).toHaveLength(2);
    expect(uses[0]).toBeGreaterThan(resolved);
    expect(uses[0]).toBeLessThan(section.indexOf("PDP_OPTIONS_BUY_CLASS}", resolved));
    expect(uses[1]).toBeGreaterThan(fallbackSku);
    expect(uses[1]).toBeLessThan(section.indexOf("PDP_OPTIONS_BUY_CLASS}", fallbackSku));
  });
});
