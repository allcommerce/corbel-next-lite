import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductPrice, ProductPriceSpace } from "@/components/product-detail/product-price";

const section = readFileSync("components/product-detail/product-detail-section.tsx", "utf8");

const rowClass = (html: string) => /^<div[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

// Liquid's price sits inline in a block (.product-info__price-block > div), so the row takes the 16px body strut
// with the 24px price: 29.6px of line box, where a flex row of the price alone is 28.8px.
describe("product page price row", () => {
  it("sets the price inline in a block, the compare-at price 12px after it", () => {
    const html = renderToStaticMarkup(
      createElement(ProductPrice, { amount: "80", compareAtAmount: "100", currencyCode: "USD" }),
    );
    expect(rowClass(html)).not.toContain("flex");
    expect(html).toContain("ms-3");
  });

  it("holds the same line box, invisible, where the price is not known yet", () => {
    const html = renderToStaticMarkup(createElement(ProductPriceSpace));
    expect(html).toMatch(/^<div aria-hidden="true" class="invisible">/);
    expect(html).toContain("text-2xl leading-[1.2]");
    expect(section).not.toContain("PDP_PRICE_LINE_CLASS");
    expect(section.match(/<ProductPriceSpace\b/g)).toHaveLength(2);
  });
});
