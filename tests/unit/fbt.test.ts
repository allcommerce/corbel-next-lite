import { describe, expect, it } from "vitest";

import { sumMoney } from "@/lib/money";
import {
  buildFbtLines,
  defaultFbtSelection,
  estimateTextWidth,
  FBT_OPTION_GEOMETRY,
  fbtOptionsFit,
  findFbtVariant,
  pickFbtCompanions,
  selectFbtOption,
} from "@/lib/product";
import type { FbtProduct, FbtVariant } from "@/lib/product/types";
import { transformFbtProduct } from "@/lib/shopify/transforms/product";
import type { ShopifyFbtProduct } from "@/lib/shopify/transforms/product/types";

const variant = (id: string, extra: Partial<FbtVariant> = {}): FbtVariant => ({
  availableForSale: true,
  id,
  image: null,
  price: { amount: "10.00", currencyCode: "USD" },
  selectedOptions: [{ name: "Title", value: "Default Title" }],
  title: "Default Title",
  ...extra,
});

const product = (handle: string, extra: Partial<FbtProduct> = {}): FbtProduct => ({
  availableForSale: true,
  featuredImage: null,
  handle,
  id: `gid://shopify/Product/${handle}`,
  isGiftCard: false,
  options: [{ name: "Title", swatches: {}, values: ["Default Title"] }],
  requiresSellingPlan: false,
  title: handle,
  variants: [variant(`gid://shopify/ProductVariant/${handle}`)],
  ...extra,
});

const options = { fallbackToRelated: true, limit: 3, selfHandle: "sofa" };
const handles = (result: { products: FbtProduct[] }) => result.products.map((p) => p.handle);

describe("pickFbtCompanions", () => {
  it("uses the manual list before any recommendation", () => {
    const result = pickFbtCompanions(
      { complementary: [product("c")], manual: [product("m")], related: [product("r")] },
      options,
    );
    expect(result.source).toBe("manual");
    expect(handles(result)).toEqual(["m"]);
  });

  it("drops the product itself, gift cards, plan-only products, and duplicates", () => {
    const result = pickFbtCompanions(
      {
        manual: [
          product("sofa"),
          product("gift", { isGiftCard: true }),
          product("plan", { requiresSellingPlan: true }),
          product("empty", { variants: [] }),
          product("a"),
          product("a"),
          product("b"),
        ],
      },
      options,
    );
    expect(handles(result)).toEqual(["a", "b"]);
  });

  it("keeps sold-out companions so they show as unavailable", () => {
    const result = pickFbtCompanions(
      { manual: [product("sold", { availableForSale: false })] },
      options,
    );
    expect(handles(result)).toEqual(["sold"]);
  });

  it("caps the list at the limit", () => {
    const result = pickFbtCompanions(
      { manual: ["a", "b", "c", "d"].map((handle) => product(handle)) },
      options,
    );
    expect(handles(result)).toEqual(["a", "b", "c"]);
  });

  it("falls back to complementary when the manual list has only the product itself", () => {
    const result = pickFbtCompanions(
      { complementary: [product("c")], manual: [product("sofa")] },
      options,
    );
    expect(result.source).toBe("complementary");
    expect(handles(result)).toEqual(["c"]);
  });

  it("falls back to related only when enabled", () => {
    const sources = { complementary: [], manual: [], related: [product("r")] };
    expect(pickFbtCompanions(sources, options)).toEqual({
      products: [product("r")],
      source: "related",
    });
    expect(pickFbtCompanions(sources, { ...options, fallbackToRelated: false })).toEqual({
      products: [],
      source: null,
    });
  });

  it("returns nothing when no source has a companion", () => {
    expect(pickFbtCompanions({}, options)).toEqual({ products: [], source: null });
  });
});

describe("FBT variant selection", () => {
  const shirt = product("shirt", {
    options: [
      { name: "Color", swatches: {}, values: ["Oat", "Moss"] },
      { name: "Size", swatches: {}, values: ["S", "M"] },
    ],
    variants: [
      variant("oat-s", {
        availableForSale: false,
        selectedOptions: [
          { name: "Color", value: "Oat" },
          { name: "Size", value: "S" },
        ],
      }),
      variant("oat-m", {
        selectedOptions: [
          { name: "Color", value: "Oat" },
          { name: "Size", value: "M" },
        ],
      }),
      variant("moss-s", {
        selectedOptions: [
          { name: "Color", value: "Moss" },
          { name: "Size", value: "S" },
        ],
      }),
    ],
  });

  it("starts from the first available variant", () => {
    expect(defaultFbtSelection(shirt)).toEqual({ Color: "Oat", Size: "M" });
  });

  it("finds the variant for a full selection, and none for a missing combination", () => {
    expect(findFbtVariant(shirt, { Color: "Moss", Size: "S" })?.id).toBe("moss-s");
    expect(findFbtVariant(shirt, { Color: "Moss", Size: "M" })).toBeUndefined();
  });

  it("moves to an existing combination when a value has no match for the others", () => {
    expect(selectFbtOption(shirt, { Color: "Oat", Size: "M" }, "Color", "Moss")).toEqual({
      Color: "Moss",
      Size: "S",
    });
    expect(selectFbtOption(shirt, { Color: "Oat", Size: "M" }, "Size", "S")).toEqual({
      Color: "Oat",
      Size: "S",
    });
  });
});

describe("buildFbtLines", () => {
  it("adds the anchor first, then each companion once", () => {
    expect(buildFbtLines("anchor", [variant("a"), variant("b")])).toEqual([
      { merchandiseId: "anchor", quantity: 1 },
      { merchandiseId: "a", quantity: 1 },
      { merchandiseId: "b", quantity: 1 },
    ]);
  });

  it("sends each companion's own quantity and leaves the anchor at one", () => {
    expect(buildFbtLines("anchor", [{ ...variant("a"), quantity: 3 }, variant("b")])).toEqual([
      { merchandiseId: "anchor", quantity: 1 },
      { merchandiseId: "a", quantity: 3 },
      { merchandiseId: "b", quantity: 1 },
    ]);
  });

  it("is the anchor alone without companions", () => {
    expect(buildFbtLines("anchor", [])).toEqual([{ merchandiseId: "anchor", quantity: 1 }]);
  });
});

describe("sumMoney", () => {
  it("adds decimal strings without float drift", () => {
    expect(
      sumMoney([
        { amount: "0.10", currencyCode: "USD" },
        { amount: "0.20", currencyCode: "USD" },
        { amount: "1299.99", currencyCode: "USD" },
      ]),
    ).toEqual({ amount: "1300.29", currencyCode: "USD" });
  });

  it("follows the currency's minor units", () => {
    expect(
      sumMoney([
        { amount: "1500", currencyCode: "JPY" },
        { amount: "250", currencyCode: "JPY" },
      ]),
    ).toEqual({ amount: "1750", currencyCode: "JPY" });
  });

  it("has no total for an empty list or mixed currencies", () => {
    expect(sumMoney([])).toBeNull();
    expect(
      sumMoney([
        { amount: "1.00", currencyCode: "USD" },
        { amount: "1.00", currencyCode: "EUR" },
      ]),
    ).toBeNull();
  });
});

describe("transformFbtProduct", () => {
  const node = (id: string, value: string, extra: Record<string, unknown> = {}) => ({
    availableForSale: true,
    components: { nodes: [] },
    id,
    image: null,
    price: { amount: "10.00", currencyCode: "USD" },
    requiresComponents: false,
    selectedOptions: [{ name: "Size", value }],
    title: value,
    ...extra,
  });
  const shopifyProduct = (nodes: ReturnType<typeof node>[], values: string[]) =>
    ({
      availableForSale: true,
      featuredImage: null,
      handle: "rug",
      id: "gid://shopify/Product/rug",
      isGiftCard: false,
      options: [{ name: "Size", optionValues: values.map((name) => ({ name })) }],
      requiresSellingPlan: false,
      title: "Rug",
      variants: { nodes },
    }) as unknown as ShopifyFbtProduct;

  it("drops variants that need a bundle builder, keeping fixed bundles", () => {
    const result = transformFbtProduct(
      shopifyProduct(
        [
          node("a", "S", { requiresComponents: true }),
          node("b", "M", { components: { nodes: [{ quantity: 1 }] }, requiresComponents: true }),
          node("c", "L"),
        ],
        ["S", "M", "L"],
      ),
    );
    expect(result.variants.map((v) => v.id)).toEqual(["b", "c"]);
    expect(result.options).toEqual([{ name: "Size", swatches: {}, values: ["M", "L"] }]);
  });

  it("offers only option values some loaded variant carries", () => {
    const result = transformFbtProduct(
      shopifyProduct([node("a", "S"), node("b", "M")], ["S", "M", "XL"]),
    );
    expect(result.options).toEqual([{ name: "Size", swatches: {}, values: ["S", "M"] }]);
  });
});

describe("fbtOptionsFit", () => {
  const group = (name: string, values: string[], swatch?: boolean) => ({
    name,
    values: values.map((value) => ({
      name: value,
      swatch: swatch ? { color: "#ccc" } : undefined,
    })),
  });
  const { md, phone } = FBT_OPTION_GEOMETRY;

  it("measures text as the body font draws it", () => {
    expect(estimateTextWidth("60 × 80 cm", 12)).toBeCloseTo(65.3, 0);
    expect(estimateTextWidth("80 × 120 cm", 10)).toBeCloseTo(57.1, 0);
    expect(estimateTextWidth("80 × 120 cm", 12)).toBeCloseTo(68.5, 0);
    expect(estimateTextWidth("AB", 10, 0.04)).toBeCloseTo(estimateTextWidth("AB", 10) + 0.8, 5);
  });

  it("keeps two size pills inline on the 160px card and sends them behind Show options on the 130px one", () => {
    const sizes = [group("Size", ["60 × 80 cm", "80 × 120 cm"])];
    expect(fbtOptionsFit(sizes, md)).toBe(true);
    expect(fbtOptionsFit(sizes, phone)).toBe(false);
  });

  it("keeps three colour swatches inline at every width", () => {
    const colors = [group("Color", ["Cream", "Clay", "Charcoal"], true)];
    expect(fbtOptionsFit(colors, md)).toBe(true);
    expect(fbtOptionsFit(colors, phone)).toBe(true);
  });

  it("wraps a fifth phone swatch, which then waits behind Show options", () => {
    const colors = [group("Color", ["A", "B", "C", "D", "E"], true)];
    expect(fbtOptionsFit(colors, md)).toBe(true);
    expect(fbtOptionsFit(colors, phone)).toBe(false);
  });

  it("never fits two option groups or a label that wraps", () => {
    expect(fbtOptionsFit([group("Size", ["S"]), group("Frame", ["Oak"])], md)).toBe(false);
    expect(fbtOptionsFit([group("Finish and upholstery fabric", ["S", "M"])], phone)).toBe(false);
    expect(fbtOptionsFit([], md)).toBe(false);
  });
});
