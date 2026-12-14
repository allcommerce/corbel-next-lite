import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductCard } from "@/components/product-card/product-card";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

const product = (values: string[]): ProductCardType => ({
  availableForSale: true,
  featuredImage: null,
  handle: "belgian-linen-throw",
  hasOptions: true,
  id: "gid://shopify/Product/1",
  isGiftCard: false,
  maxPrice: { amount: "120.0", currencyCode: "USD" },
  price: { amount: "120.0", currencyCode: "USD" },
  swatches: values.map((name, index) => ({
    color: `#00000${index}`,
    name,
    optionName: "Color",
  })),
  title: "Belgian Linen Throw",
});

const render = (values: string[]) =>
  renderToStaticMarkup(createElement(ProductCard, { product: product(values) }));
const row = (html: string) => html.slice(html.indexOf('data-slot="product-card-swatches"'));
const rowTag = (html: string) => {
  const start = html.lastIndexOf("<div", html.indexOf('data-slot="product-card-swatches"'));
  return html.slice(start, html.indexOf(">", start));
};
const dots = (html: string) =>
  row(html).match(/<span[^>]*data-slot="product-card-swatch"[^>]*>/g) ?? [];

// Liquid snippets/product-card.liquid + component-snippets.css: a wrapping row of 12px dots 5px apart, one per value of
// the swatch option, each a bordered graphic inside the card link (not a control of its own).
describe("product card swatches", () => {
  it("draw every value, with no cap and no +N count", () => {
    const html = render(["Oat", "Stone", "Clay", "Charcoal", "Olive", "Sand", "Moss"]);
    expect(dots(html)).toHaveLength(7);
    expect(row(html)).not.toMatch(/>\+\d/);
  });

  it("wrap in a row with Liquid's 5px gap and no hit-area margins", () => {
    const classes = rowTag(render(["Oat", "Stone"]));
    expect(classes).toMatch(/\bflex\b/);
    expect(classes).toMatch(/\bflex-wrap\b/);
    expect(classes).toMatch(/\bgap-\[5px\]/);
    expect(classes).not.toMatch(/-m[xytblr]?-/);
  });

  it("draw 12px round dots with a 1px field-border edge", () => {
    const [dot] = dots(render(["Oat", "Stone"]));
    for (const name of ["size-3", "shrink-0", "rounded-full", "border", "border-input"]) {
      expect(dot).toMatch(new RegExp(`[" ]${name}[" ]`));
    }
    expect(dot).not.toMatch(/ring/);
  });

  it("are graphics inside the card link, named for the colour, not links", () => {
    const html = render(["Oat", "Stone"]);
    expect(rowTag(html)).toMatch(/role="group"/);
    expect(rowTag(html)).toMatch(/aria-label="Available colors"/);
    expect(dots(html)[0]).toMatch(/role="img"/);
    expect(dots(html)[0]).toMatch(/aria-label="Oat"/);
    expect(row(html).slice(0, row(html).indexOf("</div>"))).not.toMatch(/<a\b/);
  });

  it("key each dot by option and value", () => {
    expect(readFileSync("components/product-card/product-card.tsx", "utf8")).toContain(
      "key={`${swatch.optionName}:${swatch.name}`}",
    );
  });
});
