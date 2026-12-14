import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CartEmptyState } from "@/components/cart/empty-state";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const page = source("components/cart/cart-page.tsx");
const overlay = source("components/cart/overlay.tsx");
const lineItem = source("components/cart/line-item.tsx");

describe("cart page header", () => {
  it("is Liquid's ruled page header: 24px from crumb to title, 20/24/32px over the rule", () => {
    expect(page).toContain(
      '"grid gap-6 border-b border-border pb-5 min-[750px]:pb-6 min-[990px]:pb-8"',
    );
  });

  it("starts the title on its cap line, with a pull-up where text-box is missing", () => {
    expect(page).toContain("[text-box:trim-start_cap_alphabetic]");
    expect(page).toContain(
      "not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]",
    );
  });

  it("lets the first line follow the rule by its own 20px padding below 769px, 32px with column heads", () => {
    expect(page).toContain('<Container className="grid min-[769px]:gap-8">');
  });

  it("ends a cart with lines 16px over the footer on phones and 32px from 769px", () => {
    expect(page).toContain('lines: "pb-4 min-[769px]:pb-8"');
  });

  it("ends the empty cart on Liquid's 40px section padding, scaled 0.5 below 750px and 0.75 below 990px", () => {
    expect(page).toContain('empty: "pb-5 min-[750px]:pb-7.5 min-[990px]:pb-10"');
    const empty = page.slice(page.indexOf("if (isEmpty)"), page.indexOf("</CartPageFrame>"));
    expect(empty).toContain('end="empty"');
  });
});

describe("empty cart", () => {
  it("sits 64px under the rule on phones and holds its button at Liquid's 48px", () => {
    const html = renderToStaticMarkup(createElement(CartEmptyState, { heading: "h2" }));
    expect(html).toMatch(/data-slot="cart-empty"/);
    const block = html.match(/^<div class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(block).toEqual(expect.arrayContaining(["py-16", "min-[769px]:py-24"]));
    const button = html.match(/<a[^>]*class="([^"]*)"[^>]*>Continue shopping/)?.[1] ?? "";
    expect(button.split(" ")).toContain("h-12");
    expect(button).not.toContain("py-3");
  });

  it("sets the line under the heading in the body leading, as Liquid's .cart-empty__text", () => {
    const html = renderToStaticMarkup(createElement(CartEmptyState, { heading: "h2" }));
    const text = html.match(/<p class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(text).toEqual(expect.arrayContaining(["text-base", "leading-(--body-line-height)"]));
  });
});

describe("cart drawer", () => {
  it("has an 84px title row: 20px padding round the 44px close button, no negative margins", () => {
    expect(overlay).not.toContain("-my-2.5 -me-3");
    expect(overlay).toContain("px-6 py-5");
  });

  it("stacks a drawer line's title, options and stepper as Liquid's: 4px rows, stepper 16px under", () => {
    expect(lineItem).toContain('isPage ? "gap-0.5" : "gap-1"');
    expect(lineItem).toContain('<div className="grid min-w-0 gap-4">');
  });
});

describe("drawer body rhythm", () => {
  it("puts the gift row straight after the lines, as Liquid's block .cart-drawer__body", () => {
    expect(overlay).toContain(
      'className="grid flex-1 content-start overflow-y-auto overscroll-contain px-6 py-4',
    );
  });
});
