import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HeroSlideshow } from "@/components/sections/hero-slideshow";
import { shouldPlayHeroVideo } from "@/components/sections/hero-video";
import { RichText } from "@/components/sections/rich-text";
import type { HeroSection, HeroSlide, RichTextSection, SectionFrame } from "@/lib/sections/types";
import { RICH_TEXT_SECTION_TYPE, toRichTextSection } from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

const IMAGE = { altText: "", height: 1600, url: "https://cdn.shopify.com/hero.jpg", width: 2400 };

const FRAME: SectionFrame = {
  eyebrow: "",
  heading: "",
  headerAlignment: "center",
  id: "frame",
  paddingBottom: 96,
  paddingTop: 96,
  scheme: "scheme-1",
  subheading: "",
};

function field(key: string, value: string | null, extra: Partial<ShopifySectionField> = {}) {
  return { key, reference: null, references: null, value, ...extra } as ShopifySectionField;
}

function node(type: string, fields: ShopifySectionField[], id = "n"): ShopifySectionMetaobject {
  return { fields, handle: id, id: `gid://shopify/Metaobject/${id}`, type };
}

function slide(overrides: Partial<HeroSlide> = {}): HeroSlide {
  return {
    alignment: "left",
    buttons: [],
    eyebrow: "Trade program",
    heading: "For designers",
    id: "s1",
    media: { image: IMAGE, mobileImage: null, type: "image" },
    overlayColor: null,
    overlayOpacity: 55,
    overlayStyle: "scrim",
    position: "bottom-left",
    text: "A working discount.",
    ...overrides,
  };
}

function hero(overrides: Partial<HeroSection> = {}): HeroSection {
  return {
    autoplay: false,
    autoplayInterval: 6,
    height: "medium",
    id: "hero",
    mobileHeight: "medium",
    overlayHeader: false,
    pauseOnHover: false,
    scheme: "scheme-1",
    showArrows: false,
    showPagination: false,
    slides: [slide()],
    transition: "fade",
    type: "hero",
    ...overrides,
  };
}

const render = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element);

/** Class tokens of the first `tag` element whose text starts with `text`. */
function classesOf(html: string, tag: string, text: string): string[] {
  const match = new RegExp(`<${tag} class="([^"]+)"[^>]*>${text}`).exec(html);
  return match?.[1]?.split(" ") ?? [];
}

describe("hero video", () => {
  it("still plays only the active carousel slide", () => {
    expect(shouldPlayHeroVideo({ dataset: {} }, false)).toBe(false);
    expect(shouldPlayHeroVideo({ dataset: { active: "" } }, false)).toBe(true);
    expect(shouldPlayHeroVideo({ dataset: { active: "" } }, true)).toBe(false);
  });
});

describe("hero under the transparent header (H1)", () => {
  it("keeps the scrim under the header, as Liquid dims the whole photo", () => {
    const html = render(createElement(HeroSlideshow, { section: hero({ overlayHeader: true }) }));
    expect(html).toContain("data-header-overlay");
    expect(html).not.toContain("mask-image");
  });
});

describe("rich text width (TR5)", () => {
  it("reads content_width as a 40–100 percent", () => {
    const fields = (value: string | null) =>
      node(RICH_TEXT_SECTION_TYPE, [field("body", "Copy"), field("content_width", value)]);
    expect(toRichTextSection(fields("60"))?.contentWidth).toBe(60);
    expect(toRichTextSection(fields("10"))?.contentWidth).toBe(40);
    expect(toRichTextSection(fields(null))?.contentWidth).toBeNull();
  });

  it("caps the column at that share of the container from 750px", () => {
    const section: RichTextSection = {
      ...FRAME,
      alignment: "center",
      button: null,
      contentWidth: 60,
      heading: "Apply",
      paragraphs: ["Send us your studio details."],
      type: "rich-text",
    };
    const html = render(createElement(RichText, { section }));
    expect(html).toContain("--rich-text-width:60%");
    expect(html).toContain("min-[750px]:max-w-(--rich-text-width)");
    expect(classesOf(html, "p", "Send us")).toContain("leading-[1.65]");
  });
});
