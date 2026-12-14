import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BuyButtonsFallback } from "@/components/product-detail/buy-buttons";
import { shopConfig } from "@/lib/config";

const buyButtons = readFileSync(
  join(process.cwd(), "components/product-detail/buy-buttons.tsx"),
  "utf8",
);

const FALLBACK = {
  buyItNow: true,
  label: "Add to Cart",
  price: undefined,
  quantityPicker: true,
};

describe("Buy it now", () => {
  it("is Liquid's outline button under add to cart, not the purple Shop Pay button", () => {
    const html = renderToStaticMarkup(createElement(BuyButtonsFallback, FALLBACK));
    expect(html).toContain("Buy it now");
    expect(html).toContain("border-[1.5px]");
    expect(html).not.toContain("bg-shop");
    expect(buyButtons).not.toContain("BuyWithShopLogo");
    expect(buyButtons).not.toContain("getShopPayButtonUrl");
  });

  it("checks out on its own, never through the add to cart form or the drawer", () => {
    expect(buyButtons).toContain('data-slot="buy-it-now"');
    expect(buyButtons).toContain("fetch(BUY_NOW_API_PATH");
    const before = buyButtons.slice(buyButtons.indexOf("beforeSubmit"));
    expect(before.slice(0, before.indexOf("});"))).not.toContain("buyNow");
  });
});

describe("Buy it now naming", () => {
  it("names the config switch and the props after Buy it now, not Shop Pay", () => {
    expect(shopConfig.pdp).toHaveProperty("buyItNow.isEnabled", true);
    expect(shopConfig.pdp).not.toHaveProperty("buyWithShop");
    expect(buyButtons).not.toMatch(/buyWithShop|shopHidden/);
  });

  it("drops the Shop Pay purple token now nothing paints it", () => {
    const globals = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    expect(globals).not.toContain("--color-shop");
  });
});

describe("low-stock line", () => {
  it("takes no room above the buy row, so a product with nothing low sits as Liquid's does", () => {
    const html = renderToStaticMarkup(createElement(BuyButtonsFallback, FALLBACK));
    expect(html).toContain('<div class="grid gap-2"><div class="flex flex-wrap gap-3">');
  });

  it("sits in flow 8px above the quantity row, as Liquid's margin does", () => {
    const html = renderToStaticMarkup(
      createElement(BuyButtonsFallback, {
        ...FALLBACK,
        lowStock: createElement("p", { "data-slot": "stock-notice" }, "Only 2 left in stock"),
      }),
    );
    expect(html).toContain(
      '<div class="grid gap-2"><p data-slot="stock-notice">Only 2 left in stock</p><div class="flex flex-wrap gap-3">',
    );
    expect(buyButtons).not.toMatch(/absolute[^"]*bottom-full/);
  });
});
