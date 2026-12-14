import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { removedLineFocusIndex } from "@/lib/cart";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("removedLineFocusIndex", () => {
  it("lands on the line that moved up into the removed one's place", () => {
    expect(removedLineFocusIndex(["a", "b", "c"], ["a", "c"])).toBe(1);
    expect(removedLineFocusIndex(["a", "b", "c"], ["b", "c"])).toBe(0);
  });

  it("falls back to the previous line when the last one goes", () => {
    expect(removedLineFocusIndex(["a", "b", "c"], ["a", "b"])).toBe(1);
  });

  it("takes the first removed position when several lines go at once", () => {
    expect(removedLineFocusIndex(["a", "b", "c", "d"], ["a", "d"])).toBe(1);
  });

  it("has no target when nothing was removed or nothing is left", () => {
    expect(removedLineFocusIndex(["a", "b"], ["a", "b"])).toBeNull();
    expect(removedLineFocusIndex(["a", "b"], ["a", "b", "c"])).toBeNull();
    expect(removedLineFocusIndex(["a"], [])).toBeNull();
  });
});

describe("cart page focus after a removal", () => {
  it("moves focus from a removed line to its successor's quantity control on the cart page", () => {
    const lineItem = source("components/cart/line-item.tsx");
    expect(lineItem).toContain("removedLineFocusIndex(");
    expect(lineItem).toContain('data-slot="cart-line-quantity"');
    expect(lineItem).toContain("useFocusWithin");
  });

  it("moves focus to the empty-state heading when the last line goes", () => {
    expect(source("components/cart/cart-page.tsx")).toContain("useFocusWithin");
    const empty = source("components/cart/empty-state.tsx");
    expect(empty).toContain('data-slot="cart-empty-heading"');
    expect(empty).toContain("tabIndex={-1}");
  });
});

describe("useFocusWithin", () => {
  const client = source("lib/cart/client.ts");

  it("forgets the cart when the shopper presses anywhere but one of its controls", () => {
    expect(client).toContain('document.addEventListener("pointerdown", onPointerDown, true)');
    expect(client).toContain('document.removeEventListener("pointerdown", onPointerDown, true)');
    expect(client).toMatch(/closest\([^)]*button[^)]*\)/);
  });
});
