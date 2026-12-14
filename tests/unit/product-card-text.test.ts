import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { BROWSE_GRID_GAP } from "@/components/collections/browse-grid";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const card = read("components/product-card/components.tsx");
const classesOf = (slot: string, source = card) => {
  const at = source.indexOf(`data-slot="${slot}"`);
  return source.slice(at, source.indexOf(">", at));
};
const TRIM = "TRIM,";

// Liquid's .product-card__info: rows trimmed to their ink, 16px apart, 20px under the image.
describe("product card text", () => {
  it("trims rows with text-box", () => {
    expect(card).toContain('const TRIM = "[text-box:trim-both_cap_alphabetic]";');
  });

  it("sets the title regular weight at 1.4 line height, two lines at most, trimmed with a clip allowance", () => {
    const title = classesOf("product-card-title");
    expect(title).toContain("font-normal");
    expect(title).toContain("leading-[1.4]");
    expect(title).toContain("line-clamp-2");
    expect(title).toContain("tracking-[-0.01em]");
    expect(title).toContain(TRIM);
    expect(title).toContain("py-[0.3em]");
    expect(title).toContain("-my-[0.3em]");
    expect(title).not.toContain("font-medium");
  });

  it("sets the title in the heading face at 16px, and the body face at 14px in collection grids", () => {
    const title = classesOf("product-card-title");
    expect(title).toContain("text-base");
    expect(title).toContain("font-(family-name:--font-corbel-heading)");
    expect(title).toContain("group-data-[layout=collection]/card:text-sm");
    expect(title).toContain("group-data-[layout=collection]/card:font-sans");
    // The unlayered `h3.font-heading` rule would force a 1.2 line height.
    expect(title).not.toMatch(/\sfont-heading\s/);
  });

  it("sets the vendor at 12px on a 1.6 line, one line clipped past its trimmed box", () => {
    const vendor = classesOf("product-card-vendor");
    expect(vendor).toContain("leading-[1.6]");
    expect(vendor).toContain("tracking-[0.04em]");
    expect(vendor).toContain(TRIM);
    expect(vendor).toContain("[overflow-clip-margin:0.3em]");
  });

  it("sets the price at Liquid's 500 weight in the body face, normal tracking", () => {
    const at = card.indexOf("formatCardPrice(price, maxPrice)");
    const span = card.slice(card.lastIndexOf("<span", at), at);
    expect(span).toContain("font-medium");
    expect(span).toContain("TRIM)");
    expect(span).not.toContain("font-normal");
    expect(span).not.toContain("font-mono");
    expect(span).not.toContain("tracking-tight");
  });

  it("spaces the rows 16px apart, 20px under the image, with 4px sides in collection grids only", () => {
    const content = classesOf("product-card-content");
    expect(content).toContain("gap-4");
    expect(content).toContain("pt-5");
    expect(content).toContain("group-data-[layout=collection]/card:px-1");
    expect(content).not.toContain("pb-2.5");
  });
});

// Liquid's .product-card__media and .product-card__image.
describe("product card media", () => {
  it("rounds the media 4px", () => {
    expect(classesOf("product-card-image")).toContain("rounded-media");
  });

  it("scales both images by 4% on hover with Liquid's timing, and not under reduced motion", () => {
    expect(card).toContain("group-hover/card:scale-[1.04]");
    expect(card.match(/\s+IMAGE_MOTION,/g)?.length).toBe(2);
    expect(card).toContain(
      "[transition:opacity_300ms_cubic-bezier(0.16,1,0.3,1),scale_300ms_cubic-bezier(0.2,0,0.2,1)]",
    );
    expect(card).toContain("motion-reduce:group-hover/card:scale-100");
    expect(card).not.toContain("duration-500");
  });

  it("draws badges as Liquid's pills: 10px, 0.08em tracking, sale in the scheme's sale colour", () => {
    const badge = classesOf("product-card-badge");
    expect(badge).toContain("rounded-full");
    expect(badge).toContain("text-[0.625rem]");
    expect(badge).toContain("tracking-[0.08em]");
    expect(badge).toContain("px-2.5");
    expect(card).toContain("#7A6548");
  });
});

// Liquid's .collection-grid overrides the editorial card (body-face title, 4px sides); search and home keep it.
describe("product card layout per grid", () => {
  const productCard = read("components/product-card/product-card.tsx");
  const browse = read("components/collections/browse.tsx");
  const infinite = read("components/collections/infinite-product-grid.tsx");

  it("marks the card with its layout", () => {
    expect(productCard).toContain("data-layout={layout}");
    expect(productCard).toContain('layout = "editorial"');
  });

  // Filtering /collections/all switches its results to the search query; the card must not follow.
  it("takes the layout from the route: collection pages the collection card, search the editorial one", () => {
    const search = read("app/[locale]/search/page.tsx");
    const collectionPage = read("components/collections/collection-page.tsx");
    expect(browse).not.toContain("browseCardLayout");
    expect(browse).toContain('cardLayout = "collection"');
    expect(browse).toContain("layout={cardLayout}");
    expect(search).toContain('cardLayout="editorial"');
    expect(collectionPage).not.toContain("cardLayout");
    expect(infinite).not.toContain("browseCardLayout");
    expect(infinite).toContain("layout={cardLayout}");
  });

  it("spaces browse rows 40px apart, 48px from 750px, with Liquid's column gaps, in the grid and its skeleton", () => {
    expect(BROWSE_GRID_GAP).toBe(
      "gap-x-4 gap-y-(--card-row-gap) [--card-row-gap:2.5rem] min-[750px]:gap-x-5 min-[750px]:[--card-row-gap:3rem]",
    );
    expect(infinite).toContain("BROWSE_GRID_GAP");
    expect(read("components/product/products-grid.tsx")).toContain("browseGrid ? BROWSE_GRID_GAP");
  });
});
