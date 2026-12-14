import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductDescriptionSection } from "@/components/product-detail/product-description";
import { ProductInfoOptions } from "@/components/product-detail/product-info";
import {
  getSelectedColor,
  hasColorImagePartitioning,
  isColorOption,
  isSwatchOption,
  optionValueColor,
} from "@/lib/product";
import type { ProductDetails, ProductOption } from "@/lib/product/types";

function source(file: string): string {
  return readFileSync(join(process.cwd(), file), "utf8");
}

function functionBody(file: string, name: string): string {
  const start = file.indexOf(`function ${name}(`);
  const ends = ["\nfunction ", "\nasync function ", "\nexport "]
    .map((marker) => file.indexOf(marker, start + 1))
    .filter((index) => index > start);
  return file.slice(start, Math.min(...ends, file.length));
}

const section = source("components/product-detail/product-detail-section.tsx");
const media = source("components/product-detail/product-media.tsx");
const mediaClasses = source("components/product-detail/product-media-classes.ts");
const fbtClient = source("components/product-detail/frequently-bought-together-client.tsx");
const related = source("components/product/related-products-section.tsx");
const complementary = source("components/product-detail/complementary-products.tsx");

describe("product gallery", () => {
  it("draws every gallery tile at Liquid's 4:5 portrait ratio", () => {
    // Liquid's thumbnails are 4:5 too (product-gallery-thumbnails.liquid), never square.
    expect(media).not.toContain("aspect-square");
    expect(media.match(/aspect-4\/5/g)).toHaveLength(1);
    expect(mediaClasses).toMatch(/CAROUSEL_SLIDE_CLASS =\s*"[^"]*aspect-4\/5/);
  });

  it("reserves the same portrait tiles in the skeleton and the colour slot fallbacks", () => {
    const gallery = functionBody(section, "SkeletonGallery");
    expect(gallery).toContain("CAROUSEL_SLIDE_CLASS");
    expect(gallery).toContain('className="aspect-4/5 w-full rounded-media bg-accent"');
    expect(functionBody(section, "ProductMediaArea")).not.toContain("aspect-square");
  });

  it("rounds every tile with the 4px media radius, as Liquid's gallery items", () => {
    expect(functionBody(media, "GridItem")).toContain("rounded-media");
    expect(mediaClasses).toMatch(/CAROUSEL_SLIDE_CLASS =\s*"[^"]*rounded-media/);
    expect(fbtClient).not.toMatch(/aspect-square overflow-hidden rounded-md/);
  });
});

describe("about this piece", () => {
  const html = renderToStaticMarkup(
    createElement(ProductDescriptionSection, {
      descriptionHtml: "<p>One.</p><ul><li>Two</li></ul>",
    }),
  );

  it("is a full-width section with Liquid's serif heading and readable measure", () => {
    expect(html).toMatch(/^<section[^>]*class="[^"]*pt-12 pb-16/);
    expect(html).toContain(">About this piece</h2>");
    expect(html).toMatch(/<h2 class="[^"]*font-heading[^"]*text-\[clamp\(1\.5rem,2\.4vw,2rem\)\]/);
    expect(html).toMatch(/class="[^"]*max-w-\[49\.5em\]/);
  });

  it("labels the section by a generated heading id and spaces the heading with the grid gap", () => {
    expect(html).not.toContain("product-description-heading");
    const id = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toMatch(/^<section[^>]*class="[^"]*grid gap-6/);
    expect(html).not.toMatch(/<h2[^>]*class="[^"]*mb-6/);
  });

  it("renders nothing without a description", () => {
    expect(
      renderToStaticMarkup(createElement(ProductDescriptionSection, { descriptionHtml: "" })),
    ).toBe("");
  });

  it("sits below the media and info grid, not in the info column", () => {
    expect(functionBody(section, "ProductInfoArea")).not.toContain("Description");
    expect(functionBody(section, "ProductDetailSection")).toContain("<ProductDescriptionSection");
  });
});

describe("frequently bought together", () => {
  it("is its own section below the description, not inside the info column", () => {
    expect(functionBody(section, "ProductInfoContent")).not.toContain("FrequentlyBoughtTogether");
    expect(functionBody(section, "ProductInfoFallback")).not.toContain("FrequentlyBoughtTogether");
    expect(functionBody(section, "ProductDetailSection")).toContain("<FrequentlyBoughtTogether");
  });

  it("lets its scrolling row shrink, so the cards cannot widen the page on phones", () => {
    expect(functionBody(section, "ProductDetailSection")).toMatch(
      /className="[^"]*min-w-0[^"]*" data-slot="pdp-below"/,
    );
  });

  it("reads the selected variant from the page's selection, outside the buy form", () => {
    expect(fbtClient).toContain("usePdpSelection()");
    expect(fbtClient).not.toContain("useProduct()");
  });

  it("spaces its title, cards and total with grid gaps rather than child margins", () => {
    const title =
      fbtClient.match(
        /<h2\s+className=\{cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,\s*"([^"]+)"/,
      )?.[1] ?? "";
    expect(title).toContain("text-center");
    expect(title).not.toMatch(/\bm[tb]-/);
    expect(fbtClient).not.toContain("mx-auto mt-6");
    expect(fbtClient).toContain("grid min-w-0 gap-8 md:gap-14");
  });

  it("has Liquid's centred serif title under a hairline that runs the full window width", () => {
    expect(fbtClient).toContain("border-t border-border");
    expect(fbtClient).toContain("py-8 md:py-12");
    // Outset border image: drawn past the container, but not scrollable overflow.
    expect(fbtClient).toContain(
      "[border-image:linear-gradient(var(--color-border),var(--color-border))_1/1px_0_0/0_100vw]",
    );
    expect(fbtClient).toMatch(
      /<h2\s+className=\{cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,\s*"text-center /,
    );
  });
});

describe("complete the room", () => {
  it("moves out of the info column to sit between the description and frequently bought together", () => {
    expect(functionBody(section, "ProductInfoArea")).not.toContain("PairsWellWith");
    const below = functionBody(section, "ProductDetailSection");
    const order = ["<ProductDescriptionSection", "<PairsWellWith", "<FrequentlyBoughtTogether"].map(
      (tag) => below.indexOf(tag),
    );
    expect(order.every((index) => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(functionBody(section, "PairsWellWith")).toContain('title="Complete the room"');
  });

  it("streams with frequently bought together in one boundary, so neither appears above the other late", () => {
    const below = functionBody(section, "ProductDetailSection");
    const boundary = below.slice(
      below.indexOf("<PairsWellWith") - 400,
      below.indexOf("<FrequentlyBoughtTogether"),
    );
    expect(boundary.match(/<Suspense/g)).toHaveLength(1);
    expect(below).toContain("variantPromise={variantPromise}");
  });

  it("names the view-all link for screen readers", () => {
    expect(complementary).toContain('View all<span className="sr-only"> products</span>');
  });

  it("is Liquid's complementary strip: section heading with a view-all link over product cards", () => {
    // Sizes live in product-section-classes.ts (tests/unit/complementary-products.test.ts).
    expect(complementary).toContain("{COMPLEMENTARY_SECTION_CLASS}");
    expect(complementary).toContain("items-baseline justify-between");
    expect(complementary).toContain("{COMPLEMENTARY_HEADING_CLASS}");
    expect(complementary).toContain('href="/collections"');
    expect(complementary).toContain("<ProductCard");
    expect(complementary).toContain("{COMPLEMENTARY_GRID_CLASS}");
  });
});

describe("you may also like", () => {
  it("is labelled by its own heading", () => {
    expect(related).not.toContain('aria-label="You may also like"');
    expect(related).toContain("aria-labelledby={headingId}");
  });

  it("centres the product subheading 64px (32px on phones) over a 4-column grid, as Liquid's also-like block", () => {
    expect(related).not.toContain("font-medium text-2xl");
    expect(related).toMatch(/<h2\s+className=\{cn\(\s*PRODUCT_SUBHEADING,/);
    expect(related).toContain("gap-8 pt-10 pb-10 min-[641px]:gap-16");
    expect(related).toContain(
      "grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 min-[1025px]:grid-cols-4",
    );
  });
});

describe("option swatches", () => {
  const values = (...names: string[]) => names.map((name) => ({ name }));

  it("draws native Shopify swatches", () => {
    expect(
      isSwatchOption({ name: "Upholstery", values: [{ name: "Clay", swatch: { color: "#a00" } }] }),
    ).toBe(true);
  });

  it("draws a color option only when every value maps to a colour", () => {
    expect(
      isSwatchOption({ name: "Colour", values: values("Oak", "Sage Green", "Light Blue") }),
    ).toBe(true);
    expect(isSwatchOption({ name: "Color", values: values("Oak", "Sunset") })).toBe(false);
  });

  it("draws other options, and color-like names, as text buttons", () => {
    expect(
      isSwatchOption({ name: "Upholstery", values: values("Walnut velvet", "Clay velvet") }),
    ).toBe(false);
    expect(isSwatchOption({ name: "Colorway", values: values("Black", "White") })).toBe(false);
  });

  it("accepts both spellings of colour", () => {
    expect(isColorOption({ name: "Colour", values: [{}] })).toBe(true);
    expect(isSwatchOption({ name: "Colour", values: values("Oak") })).toBe(true);
  });

  it("maps a value to Liquid's swatch colour", () => {
    expect(optionValueColor("Sage Green")).toBe("#7B8B6F");
    expect(optionValueColor("light-blue")).toBe("lightblue");
    expect(optionValueColor("Sunset")).toBeUndefined();
  });
});

describe("colour axis and swatch rendering stay separate", () => {
  const SMOKED = "https://cdn/smoked.jpg";
  const NATURAL = "https://cdn/natural.jpg";
  const option = {
    name: "Color",
    values: [
      { id: "smoked", image: SMOKED, name: "Smoked oak" },
      { id: "natural", image: NATURAL, name: "Natural oak" },
    ],
  } as unknown as ProductOption;
  const product = {
    handle: "table",
    images: [
      { altText: "Smoked", height: 800, url: SMOKED, width: 600 },
      { altText: "Natural", height: 800, url: NATURAL, width: 600 },
    ],
    options: [option],
    title: "Table",
  } as unknown as ProductDetails;

  it("keeps a Color option with off-table values as the gallery's colour axis", () => {
    expect(isColorOption(option)).toBe(true);
    expect(hasColorImagePartitioning(product.options)).toBe(true);
    expect(getSelectedColor(product, { Color: "Smoked oak" })?.image.url).toBe(SMOKED);
  });

  it("draws those values as text buttons, as Liquid's option-swatch-mode does", () => {
    expect(isSwatchOption(option)).toBe(false);
    const state = (name: string, selected: boolean) => ({
      available: true,
      crossProduct: false,
      exists: true,
      href: "#",
      name,
      selected,
    });
    const html = renderToStaticMarkup(
      createElement(ProductInfoOptions, {
        options: [
          { name: "Color", values: [state("Smoked oak", true), state("Natural oak", false)] },
        ],
      }),
    );
    expect(html).toContain('data-slot="option-picker"');
  });
});
