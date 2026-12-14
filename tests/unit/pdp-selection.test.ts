import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { FbtProduct, ProductDetails, ProductVariant } from "@/lib/product/types";

vi.mock("@/lib/params/server", () => ({ getRouteCommerceLocale: async () => "en-US" }));
vi.mock("@/lib/product/server", () => ({
  getFbtCompanions: async () => ({ products: [COMPANION], source: "complementary" }),
}));
vi.mock("@/components/cart/context", () => ({ useCartDrawer: () => ({ openOverlay() {} }) }));

const { FrequentlyBoughtTogether } =
  await import("@/components/product-detail/frequently-bought-together");
const { FrequentlyBoughtTogetherForm } =
  await import("@/components/product-detail/frequently-bought-together-client");
const { createSelectionStore, PdpSelectionProvider } =
  await import("@/components/product-detail/pdp-selection");

function variant(id: string, amount: string, title: string): ProductVariant {
  return {
    availableForSale: true,
    id,
    image: { altText: title, height: 800, url: `https://cdn/${id}.jpg`, width: 600 },
    price: { amount, currencyCode: "USD" },
    productHandle: "vase",
    productTitle: "Vase",
    requiresSellingPlan: false,
    selectedOptions: [{ name: "Color", value: title }],
    sellingPlanAllocations: [],
    title,
  } as unknown as ProductVariant;
}

const DEFAULT = variant("default", "100.0", "Sand");
const SAGE = variant("sage", "120.0", "Sage");

const COMPANION = {
  availableForSale: true,
  featuredImage: null,
  handle: "bowl",
  id: "bowl",
  options: [],
  title: "Bowl",
  variants: [{ ...SAGE, id: "bowl-1", price: { amount: "20.0", currencyCode: "USD" } }],
} as unknown as FbtProduct;

const product = {
  adjacentVariants: [],
  defaultVariant: DEFAULT,
  featuredImage: DEFAULT.image,
  handle: "vase",
  id: "vase",
  options: [],
  priceRange: {},
  title: "Vase",
} as unknown as ProductDetails;

describe("frequently bought together anchor", () => {
  it("server-renders the variant the URL selects, not the product's default", async () => {
    const element = (await FrequentlyBoughtTogether({
      product,
      variantPromise: Promise.resolve(SAGE),
    })) as ReactElement<{ fallbackVariant?: { id: string } }>;
    expect(element.props.fallbackVariant?.id).toBe("sage");
  });
});

describe("page selection store", () => {
  it("starts empty and notifies subscribers only when the selection changes", () => {
    const store = createSelectionStore();
    expect(store.get().variant).toBeUndefined();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    const sage = { variant: { id: "sage" } as never };
    store.set(sage);
    expect(store.get()).toBe(sage);
    store.set({ ...sage });
    expect(listener).toHaveBeenCalledTimes(1);
    store.set({ variant: { id: "clay" } as never });
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.set({ variant: undefined });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("keeps Add disabled until the buy form publishes, while showing the anchor's price", () => {
    const html = renderToStaticMarkup(
      createElement(
        PdpSelectionProvider,
        null,
        createElement(FrequentlyBoughtTogetherForm, {
          anchorImage: null,
          autoSelect: true,
          fallbackVariant: {
            ...SAGE,
            product: { handle: "vase", title: "Vase" },
          } as never,
          heading: "Frequently bought together",
          products: [COMPANION],
        }),
      ),
    );
    expect(html).toMatch(
      /<button[^>]*data-slot="fbt-add-all"[^>]*disabled=""[^>]*>.*Add 2 items to cart.*<\/button>/,
    );
    expect(html).toContain("$140.00");
  });
});
