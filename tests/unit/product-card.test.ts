import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { formatCardPrice, hasVariablePrice } from "@/lib/product";
import {
  newBadgeUntil,
  transformCardSwatches,
  transformShopifyProductCard,
} from "@/lib/shopify/transforms/product";

const value = (name: string, color: string | null) => ({ name, swatch: color ? { color } : null });

describe("transformCardSwatches", () => {
  it("returns the swatch option's values with colours", () => {
    expect(
      transformCardSwatches([
        { name: "Size", optionValues: [value("Small", null), value("Large", null)] },
        { name: "Upholstery", optionValues: [value("Clay", "#b46e52"), value("Oat", "#e1d6c0")] },
      ]),
    ).toEqual([
      { color: "#b46e52", image: undefined, name: "Clay", optionName: "Upholstery" },
      { color: "#e1d6c0", image: undefined, name: "Oat", optionName: "Upholstery" },
    ]);
  });

  it("uses a swatch image when there is no colour", () => {
    expect(
      transformCardSwatches([
        {
          name: "Pattern",
          optionValues: [
            { name: "Stripe", swatch: { color: null, image: { previewImage: { url: "a.jpg" } } } },
            value("Plain", "#fff"),
          ],
        },
      ])[0],
    ).toEqual({ color: undefined, image: "a.jpg", name: "Stripe", optionName: "Pattern" });
  });

  it("draws a Color option from its value names when no value has a native swatch", () => {
    expect(
      transformCardSwatches([
        { name: "Size", optionValues: [value("Small", null), value("Large", null)] },
        { name: "Color", optionValues: [value("Oat", null), value("Clay", null)] },
      ]),
    ).toEqual([
      { color: "#D2C3A5", image: undefined, name: "Oat", optionName: "Color" },
      { color: "#A9725A", image: undefined, name: "Clay", optionName: "Color" },
    ]);
  });

  it("keeps text options as text, as Liquid's option-swatch-mode does", () => {
    // Not named Color, no native swatch: buttons on the PDP, no dots on the card.
    expect(
      transformCardSwatches([
        { name: "Upholstery", optionValues: [value("Oat", null), value("Clay", null)] },
      ]),
    ).toEqual([]);
    // A Color value outside the name map keeps the whole option as text.
    expect(
      transformCardSwatches([
        { name: "Color", optionValues: [value("Oat", null), value("Sunset", null)] },
      ]),
    ).toEqual([]);
    expect(transformCardSwatches(undefined)).toEqual([]);
  });

  it("draws every value of a natively swatched option, falling back like swatch-style", () => {
    expect(
      transformCardSwatches([
        { name: "Finish", optionValues: [value("Oak", "#c49a6c"), value("Ash", null)] },
      ]),
    ).toEqual([
      { color: "#c49a6c", image: undefined, name: "Oak", optionName: "Finish" },
      { color: "#CCCCCC", image: undefined, name: "Ash", optionName: "Finish" },
    ]);
    expect(transformCardSwatches([{ name: "Color", optionValues: [value("Oak", null)] }])).toEqual([
      { color: "#C4A76C", image: undefined, name: "Oak", optionName: "Color" },
    ]);
  });
});

describe("transformShopifyProductCard", () => {
  const money = { amount: "10.0", currencyCode: "USD" as const };
  const card = (tags: string[], options: unknown[] = []) =>
    transformShopifyProductCard({
      availableForSale: true,
      compareAtPriceRange: { minVariantPrice: money },
      featuredImage: null,
      handle: "chair",
      id: "gid://shopify/Product/1",
      isGiftCard: false,
      options,
      priceRange: { maxVariantPrice: money, minVariantPrice: money },
      selectedOrFirstAvailableVariant: null,
      tags,
      title: "Chair",
      vendor: "Corbel",
    } as unknown as Parameters<typeof transformShopifyProductCard>[0]);

  // badge.liquid keys "New" off published_at, not a tag: the demo's new-arrivals (tagged "new", published
  // 2026-10-13) show no badge on 2026-12-10.
  it("ignores a new tag on a product published months ago", () => {
    expect(card(["seating", "new"]).newUntil).toBeUndefined();
  });

  it("asks for options only when a product has a choice to make", () => {
    expect(card([]).hasOptions).toBe(false);
    expect(
      card([], [{ name: "Title", optionValues: [{ name: "Default Title", swatch: null }] }])
        .hasOptions,
    ).toBe(false);
    expect(
      card([], [{ name: "Size", optionValues: [value("Small", null), value("Large", null)] }])
        .hasOptions,
    ).toBe(true);
  });
});

describe("formatCardPrice", () => {
  const usd = (amount: string) => ({ amount, currencyCode: "USD" });

  it("prefixes From when variant prices differ", () => {
    expect(formatCardPrice(usd("1280.0"), usd("1680.0"), "en-US")).toBe("From $1,280.00");
  });

  it("shows the plain price when every variant costs the same", () => {
    expect(formatCardPrice(usd("1280.0"), usd("1280.00"), "en-US")).toBe("$1,280.00");
    expect(formatCardPrice(usd("45.5"), undefined, "en-US")).toBe("$45.50");
  });

  it("formats other currencies with their own digits", () => {
    expect(
      formatCardPrice(
        { amount: "1200", currencyCode: "JPY" },
        { amount: "1800", currencyCode: "JPY" },
        "en-US",
      ),
    ).toBe("From ¥1,200");
    expect(hasVariablePrice(usd("10.0"), usd("10"))).toBe(false);
  });
});

describe("newBadgeUntil", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");

  it("runs 30 days from publishing, while for sale", () => {
    expect(newBadgeUntil("2026-11-17T11:31:45Z", true, now)).toBe("2026-12-17T11:31:45.000Z");
    expect(newBadgeUntil("2026-11-17T11:31:45Z", false, now)).toBeUndefined();
  });

  it("is absent after 30 days, or without a publish date", () => {
    expect(newBadgeUntil("2026-10-13T08:18:39Z", true, now)).toBeUndefined();
    expect(newBadgeUntil(null, true, now)).toBeUndefined();
  });
});

// Codex on #119: cards are cached with cacheLife("max"), so the badge must end on the date, not at the next fetch.
describe("New badge expiry", () => {
  const source = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

  it("hands the card the end date and hides the badge after mount once it passes", () => {
    expect(source("components/product-card/product-card.tsx")).toContain(
      '{ badge: "New", badgeUntil: product.newUntil }',
    );
    expect(source("components/product-card/components.tsx")).toContain(
      "<BadgeUntil until={badgeUntil}>",
    );
    const until = source("components/product-card/badge-until.tsx");
    expect(until).toContain('"use client"');
    expect(until).toContain("setExpired(Date.now() >= Date.parse(until))");
  });
});
