import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/collections/server", () => ({ getCollectionResults: vi.fn() }));
vi.mock("@/lib/params/server", () => ({ getRouteCommerceLocale: async () => ({}) }));

import { ImageWithText } from "@/components/sections/image-with-text";
import { parseCopy } from "@/lib/content";
import {
  IMAGE_WITH_TEXT_SECTION_TYPE,
  toImageWithTextSection,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

const IMAGE = { altText: "", height: 1200, url: "https://cdn.shopify.com/oak.jpg", width: 900 };

function field(key: string, value: string | null, extra: Partial<ShopifySectionField> = {}) {
  return { key, reference: null, references: null, value, ...extra } as ShopifySectionField;
}

function image(key: string) {
  return field(key, null, { reference: { __typename: "MediaImage" as const, image: IMAGE } });
}

function node(type: string, fields: ShopifySectionField[], id = "n"): ShopifySectionMetaobject {
  return { fields, handle: id, id: `gid://shopify/Metaobject/${id}`, type };
}

const render = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element);

describe("parseCopy", () => {
  it("splits lines into paragraphs of plain, bold and linked runs", () => {
    expect(
      parseCopy(
        "**Standard delivery.** By courier.\n\nSee our [refund policy](/policies/refund-policy) or [email](mailto:hello@corbel.example).",
      ),
    ).toEqual([
      [
        { kind: "strong", text: "Standard delivery." },
        { kind: "text", text: " By courier." },
      ],
      [
        { kind: "text", text: "See our " },
        { href: "/policies/refund-policy", kind: "link", text: "refund policy" },
        { kind: "text", text: " or " },
        { href: "mailto:hello@corbel.example", kind: "link", text: "email" },
        { kind: "text", text: "." },
      ],
    ]);
  });

  it("does not nest markup: a run that opens first keeps the other's marks literal", () => {
    expect(parseCopy("See [a **b** c](/x) and **d [e](/y) f**.")).toEqual([
      [
        { kind: "text", text: "See " },
        { href: "/x", kind: "link", text: "a **b** c" },
        { kind: "text", text: " and " },
        { kind: "strong", text: "d [e](/y) f" },
        { kind: "text", text: "." },
      ],
    ]);
  });

  it("keeps a link with an unsafe or protocol-relative target as plain text", () => {
    expect(parseCopy("Go [here](javascript:alert(1)) or [there](//evil.example)")).toEqual([
      [{ kind: "text", text: "Go [here](javascript:alert(1)) or [there](//evil.example)" }],
    ]);
  });
});

describe("image with text: square story rows and section copy", () => {
  it("frames the about-story block at 1:1 and renders bold leads and links", () => {
    const section = toImageWithTextSection(
      node(IMAGE_WITH_TEXT_SECTION_TYPE, [
        field("heading", "Leave room to move"),
        field("image_ratio", "square"),
        field("text", "Read [caring for solid wood](/blogs/journal/caring-for-solid-wood)."),
        image("image"),
      ]),
    )!;
    expect(section.imageRatio).toBe("square");
    const html = render(createElement(ImageWithText, { section }));
    expect(html).toContain("aspect-square");
    expect(html).toContain('href="/blogs/journal/caring-for-solid-wood"');
  });
});
