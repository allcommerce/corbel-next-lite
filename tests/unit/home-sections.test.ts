import { describe, expect, it } from "vitest";

import { readingMinutes } from "@/lib/blog";
import { productCountLabel } from "@/lib/sections";
import { transformArticle } from "@/lib/shopify/transforms/blogs";
import {
  COLLECTION_GRID_SECTION_TYPE,
  IMAGE_WITH_TEXT_SECTION_TYPE,
  TRUST_ITEM_TYPE,
  TRUST_STRIP_SECTION_TYPE,
  toCollectionGridSection,
  toImageWithTextSection,
  toTrustStripSection,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

function field(
  key: string,
  value: string | null,
  extra: Partial<ShopifySectionField> = {},
): ShopifySectionField {
  return { key, reference: null, references: null, value, ...extra };
}

function section(type: string, fields: ShopifySectionField[]): ShopifySectionMetaobject {
  return { fields, handle: "s", id: "gid://shopify/Metaobject/s", type };
}

function collection(
  handle: string,
  title: string,
  ids: number,
  counts: number[] | null,
  more = false,
) {
  return {
    __typename: "Collection" as const,
    handle,
    image: null,
    products: {
      filters: counts
        ? [
            { id: "filter.v.price", values: [{ count: 0 }] },
            { id: "filter.v.availability", values: counts.map((count) => ({ count })) },
          ]
        : [],
      nodes: Array.from({ length: ids }, (_, index) => ({ id: `gid://shopify/Product/${index}` })),
      pageInfo: { hasNextPage: more },
    },
    title,
  };
}

describe("toCollectionGridSection", () => {
  const grid = (extra: ShopifySectionField[]) =>
    toCollectionGridSection(
      section(COLLECTION_GRID_SECTION_TYPE, [
        field("collections", null, {
          references: {
            nodes: [
              collection("seating", "Seating", 12, [12, 0]),
              // One throw has a sold-out colour: the facet says 11, the ids say 10.
              collection("textiles", "Textiles", 10, [10, 1]),
              collection("tables", "Tables", 250, null, true),
            ],
          },
        }),
        ...extra,
      ]),
    )!;

  it("counts product ids, null past one page with no facet", () => {
    expect(grid([]).collections.map((tile) => tile.productsCount)).toEqual([12, 10, null]);
  });

  it("overrides titles line by line, keeping the collection title for blank or missing lines", () => {
    const titles = grid([field("titles", "Living Room\n\n")]).collections.map((t) => t.title);
    expect(titles).toEqual(["Living Room", "Textiles", "Tables"]);
  });
});

describe("productCountLabel", () => {
  it("pluralises like Liquid's collections.products", () => {
    expect(productCountLabel(1)).toBe("1 product");
    expect(productCountLabel(12)).toBe("12 products");
    expect(productCountLabel(0)).toBe("0 products");
  });
});

describe("toImageWithTextSection", () => {
  const iwt = (fields: ShopifySectionField[]) =>
    toImageWithTextSection(
      section(IMAGE_WITH_TEXT_SECTION_TYPE, [field("heading", "Made to last"), ...fields]),
    )!;

  it("defaults to equal columns and an outline button", () => {
    expect(iwt([])).toMatchObject({ buttonStyle: "outline", imageWidth: "equal" });
    expect(iwt([field("image_width", "huge"), field("button_style", "pill")])).toMatchObject({
      buttonStyle: "outline",
      imageWidth: "equal",
    });
  });

  it("reads the image width and button style", () => {
    expect(iwt([field("image_width", "wide"), field("button_style", "link")])).toMatchObject({
      buttonStyle: "link",
      imageWidth: "wide",
    });
    expect(iwt([field("image_width", "narrow")]).imageWidth).toBe("narrow");
  });
});

describe("toTrustStripSection", () => {
  const strip = (fields: ShopifySectionField[]) =>
    toTrustStripSection(
      section(TRUST_STRIP_SECTION_TYPE, [
        field("items", null, {
          references: {
            nodes: [
              {
                fields: [field("label", "Returns"), field("icon", "clock")],
                handle: "t",
                id: "gid://shopify/Metaobject/t",
                type: TRUST_ITEM_TYPE,
              },
            ],
          },
        }),
        ...fields,
      ]),
    )!;

  it("stacks the icon above the label unless the strip asks for inline items", () => {
    expect(strip([]).layout).toBe("stacked");
    expect(strip([field("layout", "inline")]).layout).toBe("inline");
    expect(strip([field("layout", "sideways")]).layout).toBe("stacked");
    expect(strip([]).items[0]?.icon).toBe("clock");
  });
});

describe("transformArticle", () => {
  const base = {
    authorV2: { bio: null, name: "Corbel Studio" },
    content: "Short excerpt",
    excerpt: "Short excerpt",
    handle: "caring-for-solid-wood",
    image: null,
    publishedAt: "2026-10-13T00:00:00Z",
    tags: ["Care", "Wood"],
    title: "Caring for Solid Wood",
  };
  const blog = { handle: "journal", seo: null, title: "Journal" };

  it("times the card's reading from the full text, not the truncated excerpt", () => {
    const article = transformArticle({ ...base, plainText: "word ".repeat(600) }, blog);
    expect(article.readingMinutes).toBe(2);
    expect(article.readingMinutes).toBe(readingMinutes("word ".repeat(600)));
    expect(transformArticle({ ...base, plainText: "" }, blog).readingMinutes).toBe(1);
  });
});
