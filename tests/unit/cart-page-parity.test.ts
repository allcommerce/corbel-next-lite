import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { cartItemCountLabel } from "@/lib/cart";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("cart page copy", () => {
  it("counts items as Liquid's intro does", () => {
    expect(cartItemCountLabel(1)).toBe("1 item");
    expect(cartItemCountLabel(8)).toBe("8 items");
  });
});

describe("cart page layout", () => {
  const page = source("components/cart/cart-page.tsx");

  it("opens with a breadcrumb, the Shopping Cart title and a ruled header", () => {
    expect(page).toContain("<Breadcrumbs");
    expect(page).toContain("Shopping Cart");
    expect(page).toContain("cartItemCountLabel(");
    expect(page).toMatch(/border-b border-border/);
  });

  it("sets the items beside a 380px summary with Product, Quantity and Total headings", () => {
    expect(page).toContain("min-[1025px]:grid-cols-[minmax(0,1fr)_380px]");
    for (const heading of ["Product", "Quantity", "Total"]) {
      expect(page).toContain(`>${heading}<`);
    }
  });

  it("draws the page rows on Liquid's four-column grid with a 100px image", () => {
    const line = source("components/cart/line-item.tsx");
    expect(line).toContain("min-[769px]:grid-cols-[minmax(0,1fr)_140px_auto_100px]");
    expect(line).toContain("min-[769px]:size-25");
  });
});

describe("cart summary card", () => {
  const summary = source("components/cart/summary.tsx");

  it("pins the card 120px down only beside the items, from Liquid's 1025px, not Tailwind's 1024px lg", () => {
    expect(summary).toContain("min-[1025px]:sticky min-[1025px]:top-30");
    expect(summary).not.toMatch(/\blg:(sticky|top-)/);
  });

  it("lists Liquid's summary rows and trust note", () => {
    for (const text of [
      "Order Summary",
      "Subtotal",
      "Calculated at checkout",
      "Secure Checkout",
      "Continue shopping",
      "Shipping calculated at checkout",
    ]) {
      expect(summary).toContain(text);
    }
  });

  it("checks out on the scheme's text colour, as Liquid's checkout button does", () => {
    const checkout = summary.slice(summary.indexOf("export function CartCheckout"));
    // The default Button variant paints the scheme's --button token, Liquid's scheme text colour.
    expect(checkout).toContain("<Button");
    expect(checkout).not.toMatch(/variant=/);
  });
});

describe("cart drawer", () => {
  const overlay = source("components/cart/overlay.tsx");

  it("ends with the subtotal, checkout and a View cart link", () => {
    expect(overlay).toContain("View cart");
    expect(overlay).toContain('href="/cart"');
    expect(overlay).toContain("<CartDrawerTotals");
    const totals = source("components/cart/summary.tsx");
    expect(totals.slice(totals.indexOf("export function CartDrawerTotals"))).toContain("Subtotal");
  });

  it("shows the count inline after the title", () => {
    expect(overlay).toMatch(/\(\{count\}\)/);
  });
});

describe("empty cart", () => {
  const empty = source("components/cart/empty-state.tsx");

  it("uses Liquid's dark call to action", () => {
    expect(empty).toContain("buttonVariants({");
    expect(empty).toContain("Your cart is empty");
  });
});
