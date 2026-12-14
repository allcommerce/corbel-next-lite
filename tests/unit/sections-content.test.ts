import { describe, expect, it } from "vitest";

import {
  BLOG_POSTS_SECTION_TYPE,
  COLLAGE_TILE_TYPE,
  COLLECTION_GRID_SECTION_TYPE,
  EDITORIAL_COLLAGE_SECTION_TYPE,
  FEATURED_COLLECTION_SECTION_TYPE,
  HOTSPOT_SECTION_TYPE,
  HOTSPOT_TYPE,
  IMAGE_WITH_TEXT_SECTION_TYPE,
  RICH_TEXT_SECTION_TYPE,
  toBlogPostsSection,
  toCollectionGridSection,
  toEditorialCollageSection,
  toFeaturedCollectionSection,
  toHotspotSection,
  toImageWithTextSection,
  toRichTextSection,
  toSectionPage,
  toTrustStripSection,
  TRUST_ITEM_TYPE,
  TRUST_STRIP_SECTION_TYPE,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

const IMAGE = { altText: "", height: 900, url: "https://cdn.shopify.com/table.jpg", width: 1200 };

function field(
  key: string,
  value: string | null,
  extra: Partial<ShopifySectionField> = {},
): ShopifySectionField {
  return { key, reference: null, references: null, value, ...extra };
}

function section(type: string, fields: ShopifySectionField[]): ShopifySectionMetaobject {
  return { fields, handle: "s", id: `gid://shopify/Metaobject/${type}`, type };
}

describe("section frame", () => {
  it("falls back to scheme-1 and clamps padding", () => {
    const result = toFeaturedCollectionSection(
      section(FEATURED_COLLECTION_SECTION_TYPE, [
        field("color_scheme", "scheme-9"),
        field("padding_top", "999"),
        field("padding_bottom", "-4"),
        field("heading", " Best sellers "),
      ]),
    );
    expect(result).toMatchObject({
      heading: "Best sellers",
      paddingBottom: 0,
      paddingTop: 160,
      scheme: "scheme-1",
    });
  });

  it("centres the header by default like the Liquid theme and accepts left", () => {
    const centred = toFeaturedCollectionSection(
      section(FEATURED_COLLECTION_SECTION_TYPE, [field("header_alignment", "justify")]),
    );
    const left = toFeaturedCollectionSection(
      section(FEATURED_COLLECTION_SECTION_TYPE, [field("header_alignment", "left")]),
    );
    expect(centred.headerAlignment).toBe("center");
    expect(left.headerAlignment).toBe("left");
  });
});

describe("toFeaturedCollectionSection", () => {
  it("reads the collection handle and clamps counts", () => {
    const result = toFeaturedCollectionSection(
      section(FEATURED_COLLECTION_SECTION_TYPE, [
        field("collection", null, {
          reference: {
            __typename: "Collection" as const,
            handle: "living-room",
            id: "gid://shopify/Collection/2",
          },
        }),
        field("products_count", "40"),
        field("columns_desktop", "1"),
        field("view_all_label", "View all"),
        field("view_all_link", "/collections/living-room"),
      ]),
    );
    expect(result).toMatchObject({
      collectionHandle: "living-room",
      columnsDesktop: 2,
      productsCount: 12,
      viewAll: { href: "/collections/living-room", label: "View all" },
    });
  });

  it("shows the whole catalog without a collection and drops a half-filled view-all link", () => {
    const result = toFeaturedCollectionSection(
      section(FEATURED_COLLECTION_SECTION_TYPE, [field("view_all_label", "View all")]),
    );
    expect(result.collectionHandle).toBeNull();
    expect(result.viewAll).toBeNull();
  });
});

describe("toImageWithTextSection", () => {
  it("maps image, text, and button", () => {
    const result = toImageWithTextSection(
      section(IMAGE_WITH_TEXT_SECTION_TYPE, [
        field("heading", "Made to last"),
        field("image", null, { reference: { __typename: "MediaImage" as const, image: IMAGE } }),
        field("image_position", "right"),
        field("text", "Solid oak."),
        field("button_label", "Read more"),
        field("button_link", "/pages/materials"),
      ]),
    );
    expect(result).toMatchObject({
      button: { href: "/pages/materials", label: "Read more" },
      image: { altText: "Made to last" },
      imagePosition: "right",
      text: "Solid oak.",
    });
  });

  it("defaults the image to the left and drops an empty section", () => {
    expect(
      toImageWithTextSection(
        section(IMAGE_WITH_TEXT_SECTION_TYPE, [
          field("heading", "Hi"),
          field("image_position", "top"),
        ]),
      )?.imagePosition,
    ).toBe("left");
    expect(toImageWithTextSection(section(IMAGE_WITH_TEXT_SECTION_TYPE, []))).toBeNull();
  });

  it("renders in page order alongside other section types", () => {
    const page = toSectionPage({
      handle: "home",
      sections: {
        references: {
          nodes: [
            section(IMAGE_WITH_TEXT_SECTION_TYPE, [field("heading", "A")]),
            section(FEATURED_COLLECTION_SECTION_TYPE, []),
          ],
        },
      },
    });
    expect(page.sections.map((s) => s.type)).toEqual(["image-with-text", "featured-collection"]);
  });
});

describe("toCollectionGridSection", () => {
  const collection = (handle: string, image: typeof IMAGE | null = IMAGE) => ({
    __typename: "Collection" as const,
    handle,
    image,
    products: { filters: [], nodes: [], pageInfo: { hasNextPage: false } },
    title: handle.toUpperCase(),
  });

  it("keeps collections in order and ignores other references", () => {
    const result = toCollectionGridSection(
      section(COLLECTION_GRID_SECTION_TYPE, [
        field("layout", "bento"),
        field("collections", null, {
          references: {
            nodes: [
              collection("living"),
              { __typename: "Product" as const },
              collection("bed", null),
            ],
          },
        }),
      ]),
    );
    expect(result?.layout).toBe("bento");
    expect(result?.collections).toEqual([
      {
        handle: "living",
        image: { ...IMAGE, altText: "LIVING" },
        productsCount: 0,
        title: "LIVING",
      },
      { handle: "bed", image: null, productsCount: 0, title: "BED" },
    ]);
  });

  it("defaults to grid and drops a section with no collections", () => {
    expect(
      toCollectionGridSection(
        section(COLLECTION_GRID_SECTION_TYPE, [
          field("layout", "masonry"),
          field("collections", null, { references: { nodes: [collection("a")] } }),
        ]),
      )?.layout,
    ).toBe("grid");
    expect(toCollectionGridSection(section(COLLECTION_GRID_SECTION_TYPE, []))).toBeNull();
  });
});

describe("toEditorialCollageSection", () => {
  const tile = (handle: string, fields: ShopifySectionField[]): ShopifySectionMetaobject => ({
    fields,
    handle,
    id: `gid://shopify/Metaobject/${handle}`,
    type: COLLAGE_TILE_TYPE,
  });

  it("maps image and quote tiles and drops empty ones", () => {
    const result = toEditorialCollageSection(
      section(EDITORIAL_COLLAGE_SECTION_TYPE, [
        field("tiles", null, {
          references: {
            nodes: [
              tile("a", [
                field("title", "Studio"),
                field("image", null, {
                  reference: { __typename: "MediaImage" as const, image: IMAGE },
                }),
                field("link", "javascript:alert(1)"),
                field("span", "large"),
              ]),
              tile("b", [
                field("kind", "quote"),
                field("quote", "Form follows feeling."),
                field("attribution", "Studio"),
              ]),
              tile("c", [field("kind", "quote")]),
              tile("d", [field("span", "huge")]),
            ],
          },
        }),
      ]),
    );
    expect(result?.tiles).toMatchObject([
      { href: null, kind: "image", span: "large", title: "Studio" },
      { attribution: "Studio", kind: "quote", quote: "Form follows feeling." },
    ]);
  });

  it("drops a collage with no usable tiles", () => {
    expect(toEditorialCollageSection(section(EDITORIAL_COLLAGE_SECTION_TYPE, []))).toBeNull();
  });
});

describe("toTrustStripSection", () => {
  const item = (handle: string, fields: ShopifySectionField[]): ShopifySectionMetaobject => ({
    fields,
    handle,
    id: handle,
    type: TRUST_ITEM_TYPE,
  });

  it("keeps labelled items and falls back to the award icon (the old star)", () => {
    const result = toTrustStripSection(
      section(TRUST_STRIP_SECTION_TYPE, [
        field("items", null, {
          references: {
            nodes: [
              item("a", [field("label", "Delivery"), field("icon", "shipping")]),
              item("b", [field("label", "Crafted"), field("icon", "rocket")]),
              item("c", [field("description", "No label")]),
            ],
          },
        }),
      ]),
    );
    expect(result?.items.map((i) => [i.label, i.icon])).toEqual([
      ["Delivery", "delivery"],
      ["Crafted", "award"],
    ]);
    expect(toTrustStripSection(section(TRUST_STRIP_SECTION_TYPE, []))).toBeNull();
  });
});

describe("toBlogPostsSection", () => {
  it("defaults to the news blog and clamps the count", () => {
    expect(
      toBlogPostsSection(section(BLOG_POSTS_SECTION_TYPE, [field("articles_count", "20")])),
    ).toMatchObject({ articlesCount: 6, blogHandle: "news", viewAll: null });
    expect(
      toBlogPostsSection(section(BLOG_POSTS_SECTION_TYPE, [field("blog_handle", "journal")]))
        .blogHandle,
    ).toBe("journal");
  });
});

describe("toHotspotSection", () => {
  const spot = (handle: string, fields: ShopifySectionField[]): ShopifySectionMetaobject => ({
    fields,
    handle,
    id: handle,
    type: HOTSPOT_TYPE,
  });
  const product = {
    __typename: "Product" as const,
    featuredImage: IMAGE,
    handle: "linen-floor-lamp",
    id: "gid://shopify/Product/7",
    priceRange: { minVariantPrice: { amount: "420.0", currencyCode: "USD" as const } },
    title: "Linen Floor Lamp",
  };

  it("maps product markers, clamps positions, and skips markers without a product", () => {
    const result = toHotspotSection(
      section(HOTSPOT_SECTION_TYPE, [
        field("image", null, { reference: { __typename: "MediaImage" as const, image: IMAGE } }),
        field("hotspots", null, {
          references: {
            nodes: [
              spot("a", [
                field("product", null, { reference: product }),
                field("position_x", "62"),
                field("position_y", "140"),
              ]),
              spot("b", [field("position_x", "10")]),
            ],
          },
        }),
      ]),
    );
    expect(result?.hotspots).toEqual([
      {
        id: "a",
        product: {
          handle: "linen-floor-lamp",
          image: { ...IMAGE, altText: "Linen Floor Lamp" },
          price: { amount: "420.0", currencyCode: "USD" },
          title: "Linen Floor Lamp",
        },
        x: 62,
        y: 100,
      },
    ]);
  });

  it("drops a section without an image", () => {
    expect(toHotspotSection(section(HOTSPOT_SECTION_TYPE, []))).toBeNull();
  });
});

describe("featured collection layout", () => {
  it("defaults to grid and accepts carousel", () => {
    expect(toFeaturedCollectionSection(section(FEATURED_COLLECTION_SECTION_TYPE, [])).layout).toBe(
      "grid",
    );
    expect(
      toFeaturedCollectionSection(
        section(FEATURED_COLLECTION_SECTION_TYPE, [field("layout", "carousel")]),
      ).layout,
    ).toBe("carousel");
    expect(
      toFeaturedCollectionSection(
        section(FEATURED_COLLECTION_SECTION_TYPE, [field("layout", "masonry")]),
      ).layout,
    ).toBe("grid");
  });
});

describe("toRichTextSection", () => {
  it("splits paragraphs on blank lines and needs copy", () => {
    const result = toRichTextSection(
      section(RICH_TEXT_SECTION_TYPE, [
        field("body", "Made slowly.\n\n  Built to last.  \n\n\n"),
        field("button_label", "Our story"),
        field("button_link", "/pages/about"),
      ]),
    );
    expect(result?.paragraphs).toEqual(["Made slowly.", "Built to last."]);
    expect(result?.alignment).toBe("center");
    expect(result?.button).toEqual({ href: "/pages/about", label: "Our story" });
    expect(toRichTextSection(section(RICH_TEXT_SECTION_TYPE, [field("body", " ")]))).toBeNull();
  });
});
