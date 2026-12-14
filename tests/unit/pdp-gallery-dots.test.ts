import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductMedia } from "@/components/product-detail/product-media";
import type { Image, ProductMedia as ProductMediaType } from "@/lib/media/types";

const image = (name: string): Image => ({
  altText: name,
  height: 1000,
  url: `https://cdn.shopify.com/${name}.jpg`,
  width: 800,
});
const dots = (html: string) => html.match(/aria-label="Go to slide \d+"/g)?.length ?? 0;
const asMedia = (images: Image[]): ProductMediaType[] =>
  images.map((img) => ({ alt: img.altText, id: img.url, image: img, type: "image" }));

describe("phone gallery dots", () => {
  const shared = [image("a"), image("b")];

  it("count the colour slot's tile in the server markup, so hydration adds no dot and the centred row never moves", () => {
    const slot = createElement("div", { "data-slot": "media-tile" });
    const html = renderToStaticMarkup(
      createElement(ProductMedia, {
        mobileSlot: slot,
        media: asMedia(shared),
        title: "Sofa",
      }),
    );
    expect(dots(html)).toBe(3);
  });

  it("count only the shared media without a colour slot", () => {
    const html = renderToStaticMarkup(
      createElement(ProductMedia, { media: asMedia(shared), title: "Sofa" }),
    );
    expect(dots(html)).toBe(2);
  });
});
