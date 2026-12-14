import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ColorPicker } from "@/components/product-detail/color-picker";
import { OptionPicker } from "@/components/product-detail/option-picker";
import { ProductInfoOptions } from "@/components/product-detail/product-info";
import {
  CAROUSEL_SLIDE_CLASS,
  CAROUSEL_TRACK_CLASS,
  STACKED_GALLERY_CLASS,
} from "@/components/product-detail/product-media-classes";
import {
  drawsSwatches,
  FBT_MAX_QUANTITY,
  FBT_OPTION_GEOMETRY,
  fbtOptionGroups,
  fbtOptionsFit,
  fbtSummary,
} from "@/lib/product";
import type { FbtProduct, OptionGroupState } from "@/lib/product/types";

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

const media = source("components/product-detail/product-media.tsx");
const section = source("components/product-detail/product-detail-section.tsx");
const fbtClient = source("components/product-detail/frequently-bought-together-client.tsx");
const optionPicker = source("components/product-detail/option-picker.tsx");
const colorPicker = source("components/product-detail/color-picker.tsx");
const buyButtons = source("components/product-detail/buy-buttons.tsx");
const page = source("app/[locale]/products/[handle]/page.tsx");
const story = source("components/product-detail/product-story.tsx");
const related = source("components/product/related-products-section.tsx");

const usd = (amount: string) => ({ amount, currencyCode: "USD" });

describe("phone gallery", () => {
  it("insets the strip in the page gutter instead of running it edge to edge", () => {
    expect(functionBody(media, "Carousel")).not.toContain("-mx-gutter");
    expect(functionBody(media, "Carousel")).toContain("CAROUSEL_TRACK_CLASS");
  });

  it("sizes a slide as Liquid's: the strip less a 24px peek and the 8px gap on each side, centre-snapped", () => {
    // Liquid: flex-basis calc(100% - 2 * (var(--gallery-peek) + var(--gallery-gap))), --gallery-peek 1.5rem, gap 8px.
    expect(CAROUSEL_SLIDE_CLASS).toContain("w-[calc(100%-4rem)]");
    expect(CAROUSEL_SLIDE_CLASS).toContain("snap-center");
    expect(CAROUSEL_SLIDE_CLASS).not.toContain("snap-start");
    expect(CAROUSEL_SLIDE_CLASS).toContain("rounded-media");
    expect(CAROUSEL_TRACK_CLASS.split(" ")).toContain("gap-2");
    expect(CAROUSEL_TRACK_CLASS).not.toMatch(/\bpe-/);
  });

  it("gives a lone slide the full width", () => {
    expect(CAROUSEL_SLIDE_CLASS).toContain("only:w-full");
  });

  it("scrolls a dot's slide to the centre, where its snap point is", () => {
    const carousel = functionBody(media, "Carousel");
    expect(carousel).toContain("slideOffset(container, index)");
    expect(functionBody(media, "slideOffset")).toContain("clientWidth");
  });

  it("measures a slide, not React's streaming template that can sit first in the strip", () => {
    const stride = functionBody(media, "slideStride");
    expect(stride).toContain('container.querySelector("[data-slot=media-tile]")');
    expect(stride).not.toContain("firstElementChild");
  });

  it("counts a step as a slide plus the gap, so the dots follow the narrower slides", () => {
    expect(functionBody(media, "Carousel")).toContain("slideStride(container)");
    expect(functionBody(media, "Carousel")).not.toContain("container.offsetWidth");
  });

  it("draws every slide, the colour slot's and the skeleton's with the same classes", () => {
    expect(media.match(/className=\{CAROUSEL_SLIDE_CLASS\}/g)).toHaveLength(2);
    expect(functionBody(section, "ProductMediaArea")).toContain("CAROUSEL_SLIDE_CLASS");
    const skeleton = functionBody(section, "SkeletonGallery");
    expect(skeleton).toContain("CAROUSEL_TRACK_CLASS");
    expect(skeleton).toContain("CAROUSEL_SLIDE_CLASS");
    expect(skeleton).not.toContain("-mx-gutter");
  });
});

describe("tablet gallery", () => {
  const classValue = (file: string, name: string) =>
    file.match(new RegExp(`const ${name} =\\s*"([^"]+)"`))?.[1] ?? "";

  it("trades the phone carousel for the gallery at Liquid's 750px, in the product and its skeleton", () => {
    const product = functionBody(media, "ProductMedia");
    expect(product).toMatch(/className="[^"]*\bmin-\[750px\]:hidden"/);
    expect(product).toContain('className="hidden min-[750px]:block"');
    const skeleton = functionBody(section, "SkeletonGallery");
    expect(skeleton).toMatch(/className="[^"]*\bmin-\[750px\]:hidden"/);
    expect(skeleton).toContain("hidden grid-cols-2 gap-2 min-[750px]:grid");
    for (const body of [product, skeleton]) expect(body).not.toMatch(/\blg:(hidden|block)\b/);
  });

  it("drops the slide classes no tablet uses any more", () => {
    expect(CAROUSEL_SLIDE_CLASS).not.toContain("min-[750px]");
    expect(CAROUSEL_TRACK_CLASS).not.toContain("min-[750px]");
  });

  it("keeps the media column in the flow and pins the info only above 1024px, as Liquid does", () => {
    expect(classValue(section, "PDP_MEDIA_CLASS")).toBe("min-w-0");
    const info = classValue(section, "PDP_INFO_CLASS").split(" ");
    expect(info).toEqual(
      expect.arrayContaining(["min-[1025px]:sticky", "min-[1025px]:top-20", "min-[1025px]:z-20"]),
    );
    expect(info.filter((name) => name.startsWith("lg:"))).toEqual([]);
  });
});

describe("stacked gallery", () => {
  const lead = "[&>:nth-child(1_of_[data-slot=media-tile])]:col-span-2";
  const loneLast =
    "[&>:nth-last-child(1_of_[data-slot=media-tile]):nth-child(even_of_[data-slot=media-tile])]:col-span-2";

  it("sets the lead across, the rest two to a row and a lone last one across, as Liquid's stacked layout", () => {
    expect(STACKED_GALLERY_CLASS.split(" ")).toEqual([lead, loneLast]);
    expect(STACKED_GALLERY_CLASS).not.toContain("max-h");
  });

  it("draws the product and its skeleton with it, not a single column", () => {
    expect(functionBody(media, "Grid")).toContain("STACKED_GALLERY_CLASS");
    expect(functionBody(section, "SkeletonGallery")).toContain("STACKED_GALLERY_CLASS");
    for (const file of [media, section])
      expect(file).not.toContain("data-[stacked=true]:grid-cols-1");
  });
});

describe("product gallery tiles", () => {
  it("lays the gallery out as one tile, pairs, and a lone last tile", () => {
    expect(STACKED_GALLERY_CLASS).toContain(
      "[&>:nth-child(1_of_[data-slot=media-tile])]:col-span-2",
    );
    expect(STACKED_GALLERY_CLASS).toContain(
      "[&>:nth-last-child(1_of_[data-slot=media-tile]):nth-child(even_of_[data-slot=media-tile])]:col-span-2",
    );
  });

  it("counts only tiles, so the streaming template beside the colour slot cannot take the first place", () => {
    expect(STACKED_GALLERY_CLASS).not.toMatch(/\*:first|:last-child/);
    expect(section).toContain(
      '<Suspense fallback={<div className="aspect-4/5 w-full" data-slot="media-tile" />}>',
    );
  });
});

describe("frequently bought together", () => {
  const stone: FbtProduct = {
    availableForSale: true,
    featuredImage: null,
    handle: "stone-bookends",
    id: "gid://shopify/Product/1",
    isGiftCard: false,
    options: [
      { name: "Stone", swatches: {}, values: ["Travertine", "Marble"] },
      { name: "Finish", swatches: {}, values: ["Honed"] },
    ],
    requiresSellingPlan: false,
    title: "Stone Bookends",
    variants: [
      {
        availableForSale: true,
        id: "travertine",
        image: null,
        price: usd("180.00"),
        selectedOptions: [
          { name: "Stone", value: "Travertine" },
          { name: "Finish", value: "Honed" },
        ],
        title: "Travertine",
      },
      {
        availableForSale: false,
        id: "marble",
        image: null,
        price: usd("200.00"),
        selectedOptions: [
          { name: "Stone", value: "Marble" },
          { name: "Finish", value: "Honed" },
        ],
        title: "Marble",
      },
    ],
  };

  it("counts every unit, the anchor included, and totals price times quantity", () => {
    expect(
      fbtSummary(usd("240.00"), [
        { price: usd("180.00"), quantity: 2 },
        { price: usd("60.00"), quantity: 1 },
      ]),
    ).toEqual({ count: 4, total: usd("660.00") });
    expect(fbtSummary(usd("240.00"), [])).toEqual({ count: 1, total: usd("240.00") });
    expect(fbtSummary(undefined, [{ price: usd("60.00"), quantity: 3 }])).toEqual({
      count: 4,
      total: null,
    });
  });

  it("caps the per-item stepper at Liquid's 10", () => {
    expect(FBT_MAX_QUANTITY).toBe(10);
    expect(fbtClient).toContain("value >= FBT_MAX_QUANTITY");
  });

  it("offers every option, a single value included, marking the picked and the sold-out values", () => {
    const groups = fbtOptionGroups(stone, { Finish: "Honed", Stone: "Travertine" });
    expect(groups.map((group) => group.name)).toEqual(["Stone", "Finish"]);
    expect(groups[1]?.values).toMatchObject([{ name: "Honed", selected: true }]);
    expect(fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.md)).toBe(false);
    expect(groups[0]?.values).toMatchObject([
      { available: true, exists: true, name: "Travertine", selected: true },
      { available: false, exists: true, name: "Marble", selected: false },
    ]);
    expect(groups[0]?.values[1]?.href).toBe("/products/stone-bookends?Finish=Honed&Stone=Marble");
  });

  it("offers no option for a product with only the default variant", () => {
    const plain: FbtProduct = {
      ...stone,
      options: [{ name: "Title", swatches: {}, values: ["Default Title"] }],
      variants: [
        { ...stone.variants[0]!, selectedOptions: [{ name: "Title", value: "Default Title" }] },
      ],
    };
    expect(fbtOptionGroups(plain, { Title: "Default Title" })).toEqual([]);
  });

  it("keeps one value of a one-option product as its own group, inline as in Liquid", () => {
    const single: FbtProduct = {
      ...stone,
      options: [{ name: "Size", swatches: {}, values: ["One size"] }],
      variants: [{ ...stone.variants[0]!, selectedOptions: [{ name: "Size", value: "One size" }] }],
    };
    const groups = fbtOptionGroups(single, { Size: "One size" });
    expect(groups.map((group) => group.name)).toEqual(["Size"]);
    expect(fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.phone)).toBe(true);
  });

  it("carries native swatches to the picker", () => {
    const swatched: FbtProduct = {
      ...stone,
      options: [
        { name: "Color", swatches: { Oat: { color: "#e8dcc8" } }, values: ["Oat", "Moss"] },
      ],
      variants: stone.variants.map((variant, index) => ({
        ...variant,
        selectedOptions: [{ name: "Color", value: index ? "Moss" : "Oat" }],
      })),
    };
    expect(fbtOptionGroups(swatched, { Color: "Oat" })[0]?.values[0]?.swatch).toEqual({
      color: "#e8dcc8",
    });
  });

  it("draws the product page's pickers at card size, not native selects", () => {
    expect(fbtClient).not.toContain("<select");
    expect(fbtClient).toContain("<OptionPicker card");
    expect(fbtClient).toContain("<ColorPicker card");
    const html = renderToStaticMarkup(
      createElement(OptionPicker, {
        card: true,
        option: fbtOptionGroups(stone, { Finish: "Honed", Stone: "Travertine" })[0]!,
      }),
    );
    expect(html).toContain(">Stone:</p>");
    expect(html).toMatch(/<p class="[^"]*uppercase/);
    expect(html).not.toContain("— Travertine");
  });

  it("draws swatches only when every value has a colour or an image, else labelled pills", () => {
    const values = (swatches: Array<{ color?: string; image?: string } | undefined>) => ({
      name: "Finish",
      values: swatches.map((swatch, index) => ({ name: `Value ${index}`, swatch })),
    });
    expect(drawsSwatches(values([{ image: "a.png" }, { image: "b.png" }]))).toBe(true);
    expect(drawsSwatches(values([{ color: "#fff" }, { image: "b.png" }]))).toBe(true);
    expect(drawsSwatches(values([{ image: "a.png" }, undefined]))).toBe(false);
    expect(drawsSwatches({ name: "Color", values: [{ name: "Red" }, { name: "Blue" }] })).toBe(
      true,
    );
    expect(fbtClient).toContain("drawsSwatches(option)");
  });

  it("shows native swatch images on the cards", () => {
    expect(fbtClient).not.toContain("hideImages");
    const html = renderToStaticMarkup(
      createElement(ColorPicker, {
        card: true,
        option: {
          name: "Finish",
          values: [
            {
              available: true,
              crossProduct: false,
              exists: true,
              href: "/products/x?Finish=Ash",
              name: "Ash",
              selected: true,
              swatch: { image: "https://cdn.example/ash.png" },
            },
          ],
        },
      }),
    );
    expect(html).toContain("ash.png");
  });

  it("shows options inline only where they fit the card, else Show options, as Liquid does", () => {
    const body = functionBody(fbtClient, "FbtOptions");
    expect(body).toContain("fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.md)");
    expect(body).toContain("fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.phone)");
    expect(body).toMatch(/fits\.phone && "max-md:hidden"/);
    expect(body).toMatch(/fits\.md && "md:hidden"/);
    expect(body).toContain("aria-controls={id}");
    expect(body).toContain("aria-expanded={false}");
    expect(body).toContain("Show options");
    expect(body).not.toContain("Hide options");
  });

  it("opens for good and hands focus to the picked value, as Liquid does", () => {
    const body = functionBody(fbtClient, "FbtOptions");
    expect(body).toMatch(/isOpen \? null/);
    expect(body).toContain('[aria-current="true"]');
    expect(body).toContain(".focus()");
  });

  it("estimates the fit with the card pickers' own sizes", () => {
    const { md, phone } = FBT_OPTION_GEOMETRY;
    expect([phone.cardWidth, md.cardWidth]).toEqual([130, 160]);
    expect(fbtClient).toContain('"w-32.5 shrink-0 snap-start md:w-40"');
    expect([phone.pill.fontSize, md.pill.fontSize]).toEqual([12, 12]);
    expect([phone.pill.minWidth, md.pill.minWidth]).toEqual([24, 28]);
    expect(optionPicker).toContain(
      "min-h-6 min-w-6 px-1 py-0.5 text-xs leading-[1.2] font-medium md:min-w-7",
    );
    expect(optionPicker).not.toContain("text-[0.625rem]");
    expect([phone.pill.gap, md.pill.gap]).toEqual([3, 4]);
    expect(optionPicker).toContain('"gap-0.75 md:gap-1"');
    expect([phone.swatch, md.swatch]).toEqual([
      { gap: 5, size: 24 },
      { gap: 8, size: 22 },
    ]);
    expect(colorPicker).toContain('"gap-x-1.25 gap-y-0.75 md:gap-2"');
    expect(colorPicker).toContain('"size-6 data-[selected=true]:ring-offset-1 md:size-5.5"');
    expect([phone.label.fontSize, md.label.fontSize]).toEqual([9, 12]);
    expect(optionPicker).toContain("text-[0.5625rem] font-medium tracking-[0.04em]");
  });

  it("is a filled button that names the count and the total", () => {
    expect(fbtClient).toContain("className={cn(ADD_TO_CART_CLASS");
    expect(fbtClient).not.toContain('variant="outline"');
    expect(fbtClient).toContain("label={`Add ${itemsLabel(count)} to cart`}");
    expect(fbtClient).toContain("price={total ? formatPrice(total) : undefined}");
    expect(fbtClient).not.toContain("Total price");
    expect(buyButtons).toContain("export const ADD_TO_CART_CLASS");
  });

  it("gives every available companion a stepper and a sold-out one none", () => {
    expect(fbtClient).toMatch(/variant\?\.availableForSale \? \(\s*<FbtQuantity/);
  });
});

describe("product option groups", () => {
  const group = (name: string, values: string[]): OptionGroupState => ({
    name,
    values: values.map((value, index) => ({
      available: true,
      crossProduct: false,
      exists: true,
      href: `/products/x?${name}=${value}`,
      name: value,
      selected: index === 0,
    })),
  });

  it("keeps the product's option order, whatever each option draws as", () => {
    const html = renderToStaticMarkup(
      createElement(ProductInfoOptions, {
        options: [group("Configuration", ["2-seat", "3-seat"]), group("Color", ["Red", "Blue"])],
      }),
    );
    expect(html.indexOf("Configuration")).toBeLessThan(html.indexOf("Color"));
  });
});

describe("recommendation cards", () => {
  it("hold two title lines, so prices line up across a row as in Liquid's strips", () => {
    expect(related).toContain("[&_[data-slot=product-card-title]]:min-h-[calc(1lh+1cap+0.6em)]");
  });

  it("reserve the same two lines in the placeholder cards", () => {
    expect(related).toContain("<ProductCardSkeleton className={SKELETON_TITLE_CLASS}");
    expect(related).toMatch(
      /SKELETON_TITLE_CLASS =\s*"[^"]*h-\[calc\(1lh\+1cap\)\][^"]*text-base[^"]*leading-\[1\.4\]/,
    );
  });
});

describe("sold out", () => {
  it("is worded as Liquid and the gift card word it, on every buy button", () => {
    expect(buyButtons).toContain('outOfStockText = "Sold out"');
    for (const file of [buyButtons, section, fbtClient]) expect(file).not.toContain("Out of Stock");
  });
});

describe("page end", () => {
  it("has no page padding under the story band, which runs into the footer", () => {
    expect(page).toMatch(/<Page className="[^"]*\bpb-0\b/);
  });

  it("paints Liquid's 40px section bottom padding × its 0.5 / 0.75 / 1 scale under the band (750px, 990px steps)", () => {
    expect(story).toContain("pb-[calc(3rem+20px)]");
    expect(story).toContain("min-[641px]:pb-[calc(6rem+20px)]");
    expect(story).toContain("min-[750px]:pb-[calc(6rem+30px)]");
    expect(story).toContain("min-[990px]:pb-[calc(6rem+40px)]");
    expect(story).not.toContain("2.8vw");
  });

  it("keeps the footer's distance when Recently viewed closes the page", () => {
    // Liquid's template padding (tests/unit/recently-viewed.test.ts), hidden with the strip when it is empty.
    expect(page).toContain(
      '<Container className={cn("bg-background empty:hidden", RECENTLY_VIEWED_SECTION_CLASS)}>',
    );
  });
});

describe("product story", () => {
  it("is Liquid's story grid: a rounded 4:5 image and the text centred beside it from 1025px", () => {
    expect(story).toMatch(
      /STORY_GRID_CLASS = "grid items-center gap-8 min-\[1025px\]:grid-cols-2 min-\[1025px\]:gap-16"/,
    );
    expect(story).toMatch(/STORY_MEDIA_CLASS = "[^"]*aspect-4\/5[^"]*rounded-media/);
    expect(story).toContain("text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.12]");
  });

  it("holds the band's padding and image while the story streams", () => {
    expect(page).toContain("<Suspense fallback={<ProductStorySkeleton />}>");
    const skeleton = functionBody(story, "ProductStorySkeleton");
    expect(skeleton).toContain("className={STORY_SECTION_CLASS}");
    expect(skeleton).toContain("className={STORY_GRID_CLASS}");
    expect(skeleton).toContain("className={STORY_MEDIA_CLASS}");
  });
});
