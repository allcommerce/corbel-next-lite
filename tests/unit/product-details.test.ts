import { describe, expect, it } from "vitest";

import { PRODUCT_FRAGMENT } from "@/lib/shopify/fragments/product";
import { transformProductDetailTabs } from "@/lib/shopify/transforms/product";

describe("product detail tabs", () => {
  it("reads the four detail metafields, in tab order", () => {
    const source = String(PRODUCT_FRAGMENT);
    const positions = ["materials", "dimensions", "care", "shipping"].map((key) =>
      source.indexOf(`{ namespace: "product", key: "${key}" }`),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("drops undefined and blank metafields and trims values", () => {
    expect(
      transformProductDetailTabs([
        { key: "materials", value: "  Solid oak.\n" },
        null,
        { key: "care", value: "   " },
        { key: "shipping", value: "Ships in 2 days." },
      ]),
    ).toEqual([
      { key: "materials", value: "Solid oak." },
      { key: "shipping", value: "Ships in 2 days." },
    ]);
    expect(transformProductDetailTabs(undefined)).toEqual([]);
  });
});
