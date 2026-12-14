import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BuyButtonsFallback } from "@/components/product-detail/buy-buttons";
import { OptionPicker } from "@/components/product-detail/option-picker";
import { SkeletonLine } from "@/components/product-detail/skeleton-line";

function source(file: string): string {
  return readFileSync(join(process.cwd(), file), "utf8");
}

const section = source("components/product-detail/product-detail-section.tsx");
const buyButtons = source("components/product-detail/buy-buttons.tsx");

function functionBody(file: string, name: string): string {
  const start = file.indexOf(`function ${name}(`);
  const next = file.indexOf("\nfunction ", start + 1);
  const nextAsync = file.indexOf("\nasync function ", start + 1);
  const ends = [next, nextAsync, file.indexOf("\nexport ", start + 1)].filter((i) => i > start);
  return file.slice(start, Math.min(...ends, file.length));
}

describe("product skeleton markup", () => {
  const html = renderToStaticMarkup(
    createElement(SkeletonLine, { barClassName: "w-16", className: "text-xs" }),
  );

  it("keeps the bar inside its text line, so the HTML parser does not split the line", () => {
    expect(html).toMatch(/^<p\b[\s\S]*<\/p>$/);
    expect(html).not.toMatch(/<div\b/);
  });

  it("reserves the breadcrumb row with the breadcrumb itself, so its padding tracks the real row", () => {
    const skeleton = functionBody(section, "ProductDetailSkeleton");
    expect(skeleton).toContain("<Breadcrumbs");
    expect(skeleton).not.toContain('<div aria-hidden="true" className="h-4" />');
  });

  it("is the only skeleton line the product skeleton draws", () => {
    expect(section).not.toContain("function SkeletonLine(");
  });
});

describe("low-stock line", () => {
  const page = source("app/[locale]/products/[handle]/page.tsx");

  it("is read beside the product, never holding back the product body", () => {
    const read = page.indexOf("const stockRead = loadVariantStock(handle, locale);");
    expect(read).toBeGreaterThan(-1);
    expect(read).toBeLessThan(page.lastIndexOf("await getProduct({ handle, locale })"));
    expect(page).not.toMatch(/Promise\.all\(\[\s*getProduct/);
    expect(page).toContain("stockRead={stockRead}");
  });

  it("is awaited only inside the info boundary, within the secondary read deadline", () => {
    const body = functionBody(section, "ProductInfoBody");
    expect(body).toContain("await loadStockOutcome(stockRead)");
    expect(functionBody(section, "loadStockOutcome")).toMatch(
      /withinDeadline<StockOutcome>\([\s\S]*SECONDARY_READ_DEADLINE_MS/,
    );
    const area = functionBody(section, "ProductInfoArea");
    expect(area).toContain("<ProductInfoBody");
    expect(area).not.toContain("lowStock=");
  });

  it("draws an in-time line in the skeleton and the resolved buy row alike", () => {
    const body = functionBody(section, "ProductInfoBody");
    expect(body).toMatch(/<ProductInfoFallback[\s\S]*lowStock=\{knownLowStock\}/);
    expect(body).toMatch(/<ResolvedProductInfo[\s\S]*lowStock=\{stockSlot\(outcome\)\}/);
    expect(functionBody(section, "ResolvedProductInfo")).not.toContain("getVariantStock");
  });

  it("streams a late read into the buy row's flow instead of dropping it", () => {
    expect(functionBody(section, "stockSlot")).toContain("<Suspense fallback={null}>");
    expect(functionBody(section, "LateStockNotice")).toContain("lowStockNotice(await read)");
  });
});

describe("add to cart price", () => {
  it("is shown only once the selected variant is known", () => {
    expect(buyButtons).toMatch(/const showPrice =[^;]*!isSelectionUnresolved/);
  });

  it("is passed to the fallback only when every variant costs the same", () => {
    const fallback = functionBody(section, "ProductInfoFallback");
    expect(fallback).toContain("showPrice={product.hasUniformPricing}");
    expect(buyButtons).toMatch(/showPrice && price && label === "Add to Cart"/);
  });
});

describe("sold-out option", () => {
  const html = renderToStaticMarkup(
    createElement(OptionPicker, {
      option: {
        name: "Material",
        values: [
          { available: true, exists: true, href: "/p?m=a", name: "Oak", selected: true },
          { available: false, exists: true, href: "/p?m=b", name: "Ash", selected: false },
        ],
      } as never,
    }),
  );

  it("is struck through in the muted text colour, not faded below 4.5:1", () => {
    const ash = html.match(/<a[^>]*>Ash<\/a>/)?.[0] ?? "";
    expect(ash).toContain("line-through");
    expect(ash).toContain("text-muted-foreground");
    expect(ash).not.toContain("opacity-55");
  });
});

describe("stock line slot", () => {
  it("is not reserved by the buy fallback when no variant is low, which draws the row where Liquid does", () => {
    const html = renderToStaticMarkup(
      createElement(BuyButtonsFallback, {
        buyItNow: false,
        label: null,
        price: undefined,
        quantityPicker: true,
      }),
    );
    expect(html).toMatch(/<div class="grid gap-2"><div class="flex flex-wrap gap-3">/);
  });

  it("puts the line in the buy row's flow, not over the space above it", () => {
    expect(buyButtons).not.toContain("LOW_STOCK_SLOT_CLASS");
    expect(buyButtons.match(/\{lowStock\}\s*<div className=\{BUY_ROW_CLASS\}/g)).toHaveLength(2);
  });
});
