import { describe, expect, it } from "vitest";

import { getFreeShippingProgress } from "@/lib/cart";

const threshold = { amount: 500, currencyCode: "USD" };

describe("getFreeShippingProgress", () => {
  it("reports what is left and the share covered", () => {
    expect(getFreeShippingProgress({ amount: "125.0", currencyCode: "USD" }, threshold)).toEqual({
      remaining: 375,
      share: 0.25,
    });
  });

  it("caps at the threshold", () => {
    expect(getFreeShippingProgress({ amount: "980.0", currencyCode: "USD" }, threshold)).toEqual({
      remaining: 0,
      share: 1,
    });
  });

  it("shows nothing for another currency, a missing subtotal, or a zero threshold", () => {
    expect(getFreeShippingProgress({ amount: "100.0", currencyCode: "EUR" }, threshold)).toBeNull();
    expect(getFreeShippingProgress(undefined, threshold)).toBeNull();
    expect(
      getFreeShippingProgress({ amount: "1.0", currencyCode: "USD" }, { ...threshold, amount: 0 }),
    ).toBeNull();
  });
});
