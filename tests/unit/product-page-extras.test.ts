import { describe, expect, it } from "vitest";

import { productShareLinks, taxNote } from "@/lib/product";
import { PDP_STORY_TYPE, toProductStory } from "@/lib/shopify/transforms/sections";
import type { ShopifySectionField } from "@/lib/shopify/transforms/sections/types";

describe("taxNote", () => {
  it("words the note as Liquid does for the shop's tax setting", () => {
    expect(taxNote({ taxable: true, taxesIncluded: false })).toBe(
      "Tax excluded. Shipping and taxes calculated at checkout.",
    );
    expect(taxNote({ taxable: true, taxesIncluded: true })).toBe("Tax included.");
  });

  it("mentions only shipping for a variant that is not taxed", () => {
    expect(taxNote({ taxable: false, taxesIncluded: true })).toBe(
      "Shipping calculated at checkout.",
    );
  });

  it("treats an unknown taxable flag as taxed", () => {
    expect(taxNote({ taxable: undefined, taxesIncluded: false })).toMatch(/^Tax excluded/);
  });
});

describe("productShareLinks", () => {
  const links = productShareLinks({
    imageUrl: "https://cdn.shopify.com/seat.webp?v=1",
    title: "Oma Window Seat & Co",
    url: "https://corbel.example/products/oma-window-seat",
  });

  it("builds the demo's links in Liquid's order", () => {
    expect(links.map((link) => link.label)).toEqual([
      "Facebook",
      "X",
      "Pin It",
      "WhatsApp",
      "Email",
    ]);
  });

  it("encodes the page URL, title and image", () => {
    const href = (network: string) => links.find((link) => link.network === network)?.href;
    expect(href("facebook")).toBe(
      "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcorbel.example%2Fproducts%2Foma-window-seat",
    );
    expect(href("x")).toBe(
      "https://x.com/intent/post?url=https%3A%2F%2Fcorbel.example%2Fproducts%2Foma-window-seat&text=Oma%20Window%20Seat%20%26%20Co",
    );
    expect(href("pinterest")).toBe(
      "https://pinterest.com/pin/create/button/?url=https%3A%2F%2Fcorbel.example%2Fproducts%2Foma-window-seat&description=Oma%20Window%20Seat%20%26%20Co&media=https%3A%2F%2Fcdn.shopify.com%2Fseat.webp%3Fv%3D1",
    );
    expect(href("whatsapp")).toBe(
      "https://wa.me/?text=Oma%20Window%20Seat%20%26%20Co%20https%3A%2F%2Fcorbel.example%2Fproducts%2Foma-window-seat",
    );
    expect(href("email")).toBe(
      "mailto:?subject=Oma%20Window%20Seat%20%26%20Co&body=https%3A%2F%2Fcorbel.example%2Fproducts%2Foma-window-seat",
    );
  });

  it("leaves the media parameter out without an image", () => {
    const pin = productShareLinks({ title: "Seat", url: "https://corbel.example/p" }).find(
      (link) => link.network === "pinterest",
    );
    expect(pin?.href).not.toContain("media=");
  });
});

function field(
  key: string,
  value: string | null,
  extra: Partial<ShopifySectionField> = {},
): ShopifySectionField {
  return { key, reference: null, references: null, value, ...extra };
}

function story(fields: ShopifySectionField[]) {
  return { fields, handle: "pdp-story", id: "gid://shopify/Metaobject/1", type: PDP_STORY_TYPE };
}

describe("toProductStory", () => {
  it("reads copy, image, link and splits paragraphs on blank lines", () => {
    const image = { altText: "", height: 2400, url: "https://cdn.shopify.com/t.webp", width: 1920 };
    expect(
      toProductStory(
        story([
          field("eyebrow", "Designed for living"),
          field("heading", "Built around the table, not the trend"),
          field("text", "First paragraph.\n\nSecond\nparagraph."),
          field("image", "gid://shopify/MediaImage/1", {
            reference: { __typename: "MediaImage", image },
          }),
          field("link_label", "Our material story"),
          field("link_url", "/pages/materials"),
        ]),
      ),
    ).toEqual({
      eyebrow: "Designed for living",
      heading: "Built around the table, not the trend",
      image: { ...image, altText: "Built around the table, not the trend" },
      link: { href: "/pages/materials", label: "Our material story" },
      paragraphs: ["First paragraph.", "Second\nparagraph."],
      scheme: "scheme-1",
    });
  });

  it("drops a link without a safe URL", () => {
    const result = toProductStory(
      story([
        field("heading", "Story"),
        field("link_label", "Go"),
        field("link_url", "javascript:alert(1)"),
      ]),
    );
    expect(result?.link).toBeNull();
  });

  it("is null with neither words nor image", () => {
    expect(toProductStory(story([field("eyebrow", "Only an eyebrow")]))).toBeNull();
  });
});

// The demo's PDP reads "Tax excluded. Shipping and taxes calculated at checkout.".
describe("shop tax setting", () => {
  it("mirrors the tax-exclusive stores", async () => {
    const { shopConfig } = await import("@/lib/config");
    expect(shopConfig.pdp.taxesIncluded).toBe(false);
  });
});
