import { describe, expect, it } from "vitest";

import { saleBadgeLabel, showsCardCompareAt } from "@/lib/product";

const usd = (amount: string) => ({ amount, currencyCode: "USD" as const });

describe("saleBadgeLabel", () => {
  it("shows the saving for a single price in percentage style", () => {
    expect(saleBadgeLabel(usd("75.00"), usd("75.0"), "100.00", "percentage")).toBe("-25%");
  });

  it("falls back to Sale for a price range, a negligible saving, or text style", () => {
    expect(saleBadgeLabel(usd("75.00"), usd("90.00"), "100.00", "percentage")).toBe("Sale");
    expect(saleBadgeLabel(usd("99.80"), undefined, "100.00", "percentage")).toBe("Sale");
    expect(saleBadgeLabel(usd("75.00"), undefined, "100.00", "text")).toBe("Sale");
  });
});

describe("showsCardCompareAt", () => {
  it("strikes the compare-at price whenever the card is marked down, even below 1%", () => {
    expect(showsCardCompareAt(usd("99.80"), undefined, "100.00")).toBe(true);
    expect(showsCardCompareAt(usd("75.00"), usd("75.00"), "100.00")).toBe(true);
  });

  it("hides it for a price range or no markdown", () => {
    expect(showsCardCompareAt(usd("75.00"), usd("90.00"), "100.00")).toBe(false);
    expect(showsCardCompareAt(usd("100.00"), undefined, "100.00")).toBe(false);
    expect(showsCardCompareAt(usd("100.00"), undefined, undefined)).toBe(false);
  });
});
