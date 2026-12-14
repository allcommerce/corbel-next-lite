import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ImageWithText } from "@/components/sections/image-with-text";
import type { ImageWithTextSection, SectionFrame } from "@/lib/sections/types";

const FRAME: SectionFrame = {
  eyebrow: "",
  heading: "Three principles",
  headerAlignment: "center",
  id: "frame",
  paddingBottom: 96,
  paddingTop: 96,
  scheme: "scheme-1",
  subheading: "",
};

const source = (path: string) => readFileSync(path, "utf8");

/** Class tokens of the first `tag` element whose text starts with `text`. */
function classesOf(html: string, tag: string, text: string): string[] {
  const match = new RegExp(`<${tag} class="([^"]+)"[^>]*>${text}`).exec(html);
  return match?.[1]?.split(" ") ?? [];
}

describe("about headings at Liquid's base h2 leading", () => {
  it("sets a story row's heading at 1.2 and its copy at body + 0.15", () => {
    const story: ImageWithTextSection = {
      ...FRAME,
      button: null,
      buttonStyle: "outline",
      heading: "Founded",
      image: null,
      imagePosition: "left",
      imageRatio: "portrait",
      imageWidth: "equal",
      text: "Corbel began",
      type: "image-with-text",
    };
    const html = renderToStaticMarkup(createElement(ImageWithText, { section: story }));
    expect(classesOf(html, "h2", "Founded")).toContain("leading-[1.2]");
    expect(html).toMatch(/class="[^"]*leading-\[1\.75\][^"]*"><p>Corbel began/);
  });

  it("keeps a landscape image-with-text at the section header's 1.15 and 1.7", () => {
    const row: ImageWithTextSection = {
      ...FRAME,
      button: null,
      buttonStyle: "outline",
      heading: "Made for",
      image: null,
      imagePosition: "left",
      imageRatio: "landscape",
      imageWidth: "equal",
      text: "Copy",
      type: "image-with-text",
    };
    const html = renderToStaticMarkup(createElement(ImageWithText, { section: row }));
    expect(classesOf(html, "h2", "Made for")).toContain("leading-[1.15]");
    expect(html).toMatch(/class="[^"]*leading-\[1\.7\][^"]*"><p>Copy/);
  });
});

describe("price line height", () => {
  it("sets the card price row at Liquid's .price 1.4", () => {
    const card = source("components/product-card/components.tsx");
    expect(card).toContain('"text-sm leading-[1.4] font-medium text-foreground"');
    expect(card).toContain('"font-sans text-xs leading-[1.4] tracking-normal');
  });

  it("sets the FBT item price at 1.4", () => {
    expect(source("components/product-detail/frequently-bought-together-client.tsx")).toMatch(
      /text-xs leading-\[1\.4\] text-muted-foreground tabular-nums md:text-sm/,
    );
  });
});

describe("product story band", () => {
  it("paints the band with the scheme's stone tint, Liquid's --stone-bg", () => {
    expect(source("components/product-detail/product-story.tsx")).toMatch(
      /STORY_SECTION_CLASS =\s*"bg-stone /,
    );
    const theme = source("app/corbel-theme.css");
    expect(theme).toContain("--color-stone: var(--stone);");
    expect(theme).toContain("--stone: color-mix(in srgb, var(--border) 60%, var(--background));");
    expect(theme).toContain("--stone: color-mix(in srgb, var(--border) 40%, var(--background));");
  });
});

describe("buttons at Liquid's .btn line-height 1", () => {
  it.each([
    ["components/newsletter/newsletter-form.tsx", /className="h-12 px-6 leading-none /],
    ["components/sections/rich-text.tsx", /inline-flex h-12 items-center [^"]*leading-none/],
  ])("%s", (path, pattern) => {
    expect(source(path)).toMatch(pattern);
  });
});

describe("footer brand", () => {
  const footer = source("components/footer/index.tsx");

  it("sets the logo at 24px on a 1 line, trimmed to its baseline under a 10px pad", () => {
    expect(footer).toMatch(
      /pt-2\.5 font-heading text-2xl leading-none [^"]*\[text-box:trim-end_cap_alphabetic\]/,
    );
    expect(footer).not.toContain("text-3xl font-medium tracking-[0.04em]");
  });

  it("holds the description to 280px, on the link columns' pitch from 768px", () => {
    expect(footer).toMatch(
      /"max-w-70 text-sm leading-\[1\.6\] [^"]*min-\[768px\]:leading-\[calc\(1\.6em\+0\.5rem\)\]"/,
    );
  });
});

describe("cart page line", () => {
  it("tops the title on the image's top edge, as Liquid's row does", () => {
    const line = source("components/cart/line-item.tsx");
    expect(line).toContain('"flex min-w-0 items-start gap-4 max-[769px]:w-full min-[769px]:gap-5"');
    expect(line).not.toContain("shrink-0 self-center");
  });
});

describe("journal tag pills", () => {
  const blog = source("components/blog/blog-index.tsx");

  it("space the row as Liquid's .blog-filters: 8px apart, 24px over the rule, 40px under it", () => {
    expect(blog).toContain('className="mb-10 flex flex-wrap gap-2 border-b border-border pb-6"');
  });

  it("size each pill as .blog-filters__chip: 44px tall, 8px by 20px padding, 12/500 at 0.04em", () => {
    expect(blog).toContain(
      '"inline-flex min-h-11 items-center rounded-full border px-5 py-2 text-xs font-medium tracking-[0.04em] transition-colors"',
    );
  });
});

describe("story row rhythm", () => {
  it("sets the copy --stack-gap-4 under a story heading, --stack-gap-6 in image-with-text", () => {
    expect(source("components/sections/image-with-text.tsx")).toContain(
      'cn("grid", isPortrait ? GAP_4 : GAP_6)',
    );
  });
});

describe("heading font faces", () => {
  it("load the real italic, as Liquid's font_modify 'style', 'italic' does, so quotes wrap at its width", () => {
    const fonts = source("app/fonts.ts");
    for (const face of ["Cormorant", "Playfair_Display", "Lora", "DM_Serif_Display"]) {
      const options = fonts.match(new RegExp(String.raw`= ${face}\(\{([^}]*)\}`))?.[1] ?? "";
      expect(options, face).toContain('style: ["normal", "italic"]');
    }
  });
});
