import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductDescriptionSection } from "@/components/product-detail/product-description";
import {
  PRODUCT_SUBHEADING,
  SECTION_HEADING_TRIM,
} from "@/components/product-detail/product-section-classes";

function source(file: string): string {
  return readFileSync(join(process.cwd(), file), "utf8");
}

const section = source("components/product-detail/product-detail-section.tsx");
const media = source("components/product-detail/product-media.tsx");
const related = source("components/product/related-products-section.tsx");
const fbt = source("components/product-detail/frequently-bought-together-client.tsx");

function classValue(file: string, name: string): string {
  return file.match(new RegExp(`const ${name} =\\s*"([^"]+)"`))?.[1] ?? "";
}

describe("product page subheadings", () => {
  it("are Liquid's --type-product-subheading: 24px on phones to 32px", () => {
    expect(PRODUCT_SUBHEADING).toContain("text-[clamp(1.5rem,2.4vw,2rem)]");
  });

  it("set You may also like at 32/36.8, not the 40px section heading", () => {
    expect(related).not.toMatch(/\bSECTION_HEADING\b(?!_TRIM)/);
    expect(related).toMatch(
      /cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,\s*"[^"]*leading-\[1\.15\]/,
    );
  });

  it("set Frequently bought together on the same 1.15 line", () => {
    expect(fbt).toMatch(
      /cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,\s*"[^"]*leading-\[1\.15\]/,
    );
  });

  it("set About this piece 48px under the gallery's 40px, as Liquid's 24px layout end plus 64px block", () => {
    const html = renderToStaticMarkup(
      createElement(ProductDescriptionSection, { descriptionHtml: "<p>Hand-woven.</p>" }),
    );
    expect(html).toMatch(/^<section[^>]*class="[^"]*pt-12 pb-16/);
    expect(html).toContain("clamp(1.5rem,2.4vw,2rem)");
  });
});

describe("product page section headers", () => {
  it("trim the heading to its cap height as Liquid's section header, with a pull-in where text-box is missing", () => {
    expect(SECTION_HEADING_TRIM).toContain("[text-box:trim-both_cap_alphabetic]");
    expect(SECTION_HEADING_TRIM).toContain(
      "not-supports-[text-box:trim-both_cap_alphabetic]:my-[calc((1cap-1lh)/2)]",
    );
    expect(related).toMatch(/cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,/);
    expect(fbt).toMatch(/cn\(\s*PRODUCT_SUBHEADING,\s*SECTION_HEADING_TRIM,/);
  });

  it("put Frequently bought together's cards 64px under its cap line (40px on phones) and its button 40px under them", () => {
    expect(fbt).toContain('<div className="grid min-w-0 gap-8 md:gap-14">');
    expect(fbt).toMatch(/className="grid gap-10 border-t border-border/);
  });

  it("keep the phone strip inside the column, its arrows 16px over the button", () => {
    expect(fbt).toContain('<div className="grid min-w-0">');
    expect(fbt).toContain('"flex justify-center gap-3 pb-4 md:hidden"');
  });
});

describe("product page top", () => {
  it("holds the gallery 24px under the breadcrumb at every width, not the 40px section gap", () => {
    expect(classValue(section, "PDP_TOP_CLASS")).toMatch(/^grid gap-6\b/);
    expect(section.match(/className=\{PDP_TOP_CLASS\}/g)).toHaveLength(2);
  });

  // Liquid's top padding steps to 24px at 990px, but the trail's pull-up only follows at 1025px.
  it("drops the trail 6px between 990 and 1024px, as Liquid's breadcrumb pull lags its top padding", () => {
    expect(classValue(section, "PDP_TOP_CLASS")).toBe("grid gap-6 min-[990px]:max-[1025px]:pt-1.5");
    expect(section.match(/className=\{PDP_TOP_CLASS\}/g)).toHaveLength(2);
  });

  it("starts the side-by-side info 16px below the gallery top", () => {
    expect(classValue(section, "PDP_INFO_CLASS")).toContain("min-[750px]:pt-4");
  });

  it("sets the vendor on Liquid's 1.6 line", () => {
    expect(classValue(section, "PDP_VENDOR_CLASS")).toContain("leading-[1.6]");
  });

  it("spaces the desktop gallery with Liquid's 8px gap", () => {
    expect(media).toContain('"grid grid-cols-2 gap-2"');
    expect(section).toContain("hidden grid-cols-2 gap-2 min-[750px]:grid");
  });
});

describe("phone gallery pager", () => {
  it("sits 12px under the slides", () => {
    expect(media).toContain('<div className="grid gap-3">');
    expect(section).toContain('<div className="grid gap-3 min-[750px]:hidden">');
  });

  it("draws Liquid's dots: 8px outlined circles, the current one a 12px filled pill, in 24px targets", () => {
    expect(media).toContain("size-6");
    expect(media).toContain("h-2 w-2 rounded-full border border-input");
    expect(media).toContain("group-aria-current/dot:w-3");
    expect(media).toContain("group-aria-current/dot:bg-foreground");
    expect(media).not.toContain("bg-foreground w-8");
  });
});

describe("frequently bought together on phones", () => {
  it("scrolls 12px apart without the + separators, which return from 768px", () => {
    expect(fbt).toContain("gap-3");
    expect(fbt).toContain("md:gap-[29.2px]");
    expect(fbt).toMatch(/<PlusIcon[\s\S]{0,80}className="[^"]*hidden[^"]*md:block/);
  });

  it("spans the window from 768px, so four 160px cards share one row as in Liquid", () => {
    const strip = fbt.match(/<ul\s+className="([^"]+)"/)?.[1] ?? "";
    expect(strip).toContain("-mx-gutter");
    expect(strip).not.toContain("md:mx-0");
  });

  it("puts previous and next arrows under the strip, phones only", () => {
    expect(fbt).toContain('aria-label="Previous slide"');
    expect(fbt).toContain('aria-label="Next slide"');
    expect(fbt).toMatch(/className="[^"]*md:hidden[^"]*"\s+data-slot="fbt-arrows"/);
  });

  it("sets Show options at 12px", () => {
    expect(fbt).not.toContain("text-[0.625rem]");
  });
});
