import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { StockNotice } from "@/components/product-detail/stock-notice";
import { TrustBadges } from "@/components/product-detail/trust-badges";

vi.mock("@/lib/product/client", () => ({
  useProductForm: () => ({ selectedVariant: { id: "low" } }),
}));

function source(file: string): string {
  return readFileSync(join(process.cwd(), file), "utf8");
}

const section = source("components/product-detail/product-detail-section.tsx");
const buyButtons = source("components/product-detail/buy-buttons.tsx");
const optionPicker = source("components/product-detail/option-picker.tsx");
const share = source("components/product-detail/product-share.tsx");
const stock = source("components/product-detail/stock-notice.tsx");
const tabs = source("components/product-detail/product-detail-tabs.tsx");

function classValue(file: string, name: string): string {
  const match = file.match(new RegExp(`const ${name} =\\s*"([^"]+)"`));
  return match?.[1] ?? "";
}

describe("product page grid", () => {
  const grid = classValue(section, "PDP_GRID_CLASS");

  it("splits media and info 1fr 1fr with Liquid's 40px gap from 750px and 24px below", () => {
    expect(grid).toContain("min-[750px]:grid-cols-2");
    expect(grid).toContain("min-[750px]:gap-10");
    expect(grid).toMatch(/(^| )gap-6( |$)/);
    expect(section).not.toContain("lg:grid-cols-10");
    expect(section).not.toContain("lg:col-span-");
  });

  it("is the grid both the product and its skeleton render", () => {
    expect(section.match(/className=\{PDP_GRID_CLASS\}/g)).toHaveLength(2);
    expect(section).toContain('className={PDP_GRID_CLASS} data-slot="pdp-grid"');
    expect(section).toContain(
      'className={PDP_GRID_CLASS} data-route-skeleton data-slot="pdp-grid"',
    );
  });
});

describe("product info header", () => {
  it("sizes the title like Liquid's h1 title block", () => {
    const title = classValue(section, "PDP_TITLE_CLASS");
    expect(title).toContain("text-[clamp(2rem,3vw,2.5rem)]");
    expect(title).toContain("font-normal");
    expect(title).toContain("leading-[1.12]");
    expect(title).not.toMatch(/text-(4|5)xl/);
  });

  it("closes the price block with a hairline", () => {
    expect(classValue(section, "PDP_PRICE_BLOCK_CLASS")).toMatch(/border-b.*pb-6|pb-6.*border-b/);
  });
});

describe("variant picker", () => {
  it("labels the size group with its selected value", () => {
    expect(optionPicker).toContain("— {selectedValue}");
  });
});

describe("buy buttons", () => {
  it("shows the price in the add to cart label", () => {
    expect(buyButtons).toContain("AddToCartLabel");
    expect(buyButtons).toMatch(/— \{price\}/);
  });

  it("puts the low-stock line above the quantity row, as Liquid does", () => {
    const stockAt = buyButtons.indexOf("{lowStock}");
    const rowAt = buyButtons.indexOf('aria-label="Item quantity"');
    expect(stockAt).toBeGreaterThan(-1);
    expect(stockAt).toBeLessThan(rowAt);
    const tail = section.slice(
      section.indexOf("function ProductInfoTail"),
      section.indexOf("function productUrl"),
    );
    expect(tail).toContain("<TrustBadges />");
    expect(tail).not.toContain("StockNotice");
  });
});

describe("low-stock line", () => {
  it("is Liquid's small clock-icon warning", () => {
    expect(stock).toContain("ClockIcon");
    expect(stock).toContain("text-xs");
    expect(stock).toContain("text-destructive");
  });

  it("is one 19.2px line, Liquid's 12px text at 1.6, with no fixed height", () => {
    const html = renderToStaticMarkup(
      createElement(StockNotice, { quantities: { low: 2 }, threshold: 5 }),
    );
    expect(html).toContain("Only 2 left in stock");
    expect(html).toContain("leading-[1.6]");
    expect(html).not.toMatch(/\bh-4\b/);
    expect(html).not.toContain(' hidden=""');
  });

  it("is display:none for a variant that is not low, so it takes no room, as Liquid's is", () => {
    const html = renderToStaticMarkup(
      createElement(StockNotice, { quantities: { low: 12 }, threshold: 5 }),
    );
    expect(html).toMatch(/^<p[^>]* hidden=""/);
    expect(html).not.toContain("left in stock");
  });
});

describe("trust badges", () => {
  const html = renderToStaticMarkup(createElement(TrustBadges));

  it("is one wrapping row of small muted items under a hairline", () => {
    expect(html).toMatch(/class="[^"]*flex[^"]*flex-wrap[^"]*border-t/);
    expect(html).not.toContain("grid");
    expect(html.match(/<li class="[^"]*text-xs/g)).toHaveLength(3);
  });
});

describe("share buttons", () => {
  it("are bordered buttons", () => {
    expect(classValue(share, "ITEM_CLASS")).toMatch(/border.*rounded-lg|rounded-lg.*border/);
  });
});

describe("product detail accordion", () => {
  it("uses Liquid's labels and a plus/minus mark", () => {
    expect(tabs).toContain('shipping: "Shipping"');
    expect(tabs).not.toContain("uppercase");
    expect(tabs).toContain("after:rotate-90");
  });

  it("sets row labels at line-height normal, so a row is Liquid's 58px (20px padding each side)", () => {
    expect(tabs).toMatch(/<AccordionTrigger\s+className="[^"]*leading-\[normal\]/);
  });
});

describe("product skeleton", () => {
  const skeleton = section.slice(section.indexOf("export function ProductDetailSkeleton"));

  it("reproduces the stacked desktop gallery, two tiles to a row", () => {
    expect(skeleton).toContain("STACKED_GALLERY_CLASS");
    expect(skeleton).toContain("hidden grid-cols-2 gap-2 min-[750px]:grid");
    expect(skeleton).not.toContain('"hidden grid-cols-2 gap-2.5 lg:grid"');
  });

  it("reserves the carousel dots row at its real 24px height", () => {
    expect(skeleton).not.toContain('className="h-1.5"');
    expect(skeleton).toContain("h-6");
  });

  it("draws the info header with the real header classes", () => {
    expect(skeleton).toContain("PDP_TITLE_CLASS");
    expect(skeleton).toContain("PDP_PRICE_BLOCK_CLASS");
  });
});
