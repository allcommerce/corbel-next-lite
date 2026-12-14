import { describe, expect, it } from "vitest";

import { findListedVariant, getSelectedColor } from "@/lib/product";
import type { ProductDetails } from "@/lib/product/types";

const BLUE_IMAGE = { altText: "Blue chair", height: 800, url: "https://cdn/blue.jpg", width: 600 };

const product = {
  handle: "chair",
  images: [BLUE_IMAGE],
  options: [
    {
      name: "Color",
      values: [
        { id: "blue", image: BLUE_IMAGE.url, name: "Blue" },
        { id: "red", image: "https://cdn/red.jpg", name: "Red" },
        { id: "green", name: "Green" },
      ],
    },
    { name: "Size", values: [{ id: "s", name: "S" }] },
  ],
  title: "Chair",
} as unknown as ProductDetails;

describe("getSelectedColor", () => {
  it("returns the selected color's gallery image and option", () => {
    expect(getSelectedColor(product, { Color: "Blue", Size: "S" })).toEqual({
      image: BLUE_IMAGE,
      option: { name: "Color", value: "Blue" },
    });
  });

  it("falls back to an unsized image when the color image is not in the gallery", () => {
    expect(getSelectedColor(product, { Color: "Red" })).toEqual({
      image: { altText: "Chair", height: 0, url: "https://cdn/red.jpg", width: 0 },
      option: { name: "Color", value: "Red" },
    });
  });

  it("returns nothing for a color without an image or no color selection", () => {
    expect(getSelectedColor(product, { Color: "Green" })).toBeUndefined();
    expect(getSelectedColor(product, { Size: "S" })).toBeUndefined();
  });
});

function variant(id: string, color: string, size: string, productHandle = "chair") {
  return {
    id,
    productHandle,
    selectedOptions: [
      { name: "Color", value: color },
      { name: "Size", value: size },
    ],
  };
}

describe("findListedVariant", () => {
  const variants = [
    variant("blue-s", "Blue", "S"),
    variant("blue-m", "Blue", "M"),
    variant("red-s", "Red", "S", "chair-red"),
  ];
  const listed = { ...product, variants, variantsComplete: true } as unknown as ProductDetails;

  it("answers a combination from a complete variant list", () => {
    expect(findListedVariant(listed, { Color: "Blue", Size: "M" })?.id).toBe("blue-m");
  });

  it("returns nothing for a missing combination or another product's variant", () => {
    expect(findListedVariant(listed, { Color: "Red", Size: "M" })).toBeUndefined();
    expect(findListedVariant(listed, { Color: "Red", Size: "S" })).toBeUndefined();
    expect(findListedVariant(listed, { Color: "Blue" })).toBeUndefined();
  });

  it("never answers from a partial or missing list", () => {
    const partial = { ...listed, variantsComplete: false };
    expect(findListedVariant(partial, { Color: "Blue", Size: "S" })).toBeUndefined();
    const missing = { ...listed, variants: undefined };
    expect(findListedVariant(missing, { Color: "Blue", Size: "S" })).toBeUndefined();
  });
});
