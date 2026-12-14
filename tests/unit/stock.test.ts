import { describe, expect, it } from "vitest";

import { getLowStockQuantity, hasLowStockVariant } from "@/lib/product";

describe("getLowStockQuantity", () => {
  const quantities = { a: 3, b: 0, c: 12, d: 5 };

  it("returns a count at or under the threshold", () => {
    expect(getLowStockQuantity(quantities, "a", 5)).toBe(3);
    expect(getLowStockQuantity(quantities, "d", 5)).toBe(5);
  });

  it("returns null for sold-out, well-stocked, unknown, or unselected variants", () => {
    expect(getLowStockQuantity(quantities, "b", 5)).toBeNull();
    expect(getLowStockQuantity(quantities, "c", 5)).toBeNull();
    expect(getLowStockQuantity(quantities, "z", 5)).toBeNull();
    expect(getLowStockQuantity(quantities, undefined, 5)).toBeNull();
  });
});

describe("hasLowStockVariant", () => {
  it("is true when any variant can show the low-stock line", () => {
    expect(hasLowStockVariant({ a: 12, b: 2 }, 5)).toBe(true);
  });

  it("is false when every variant is sold out or well stocked", () => {
    expect(hasLowStockVariant({ a: 0, b: 12 }, 5)).toBe(false);
    expect(hasLowStockVariant({}, 5)).toBe(false);
  });
});
