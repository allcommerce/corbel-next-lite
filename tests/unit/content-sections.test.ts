import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BadgeIcon } from "@/components/sections/badge-icon";
import { BlogCarousel } from "@/components/sections/blog-carousel";
import { scrimPair } from "@/components/sections/hero-slideshow";
import { TrustStrip } from "@/components/sections/trust-strip";
import { BADGE_ICONS, type TrustStripSection } from "@/lib/sections/types";
import {
  HERO_SECTION_TYPE,
  HERO_SLIDE_TYPE,
  IMAGE_WITH_TEXT_SECTION_TYPE,
  TRUST_ITEM_TYPE,
  TRUST_STRIP_SECTION_TYPE,
  toHeroSection,
  toImageWithTextSection,
  toTrustStripSection,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

function field(
  key: string,
  value: string | null,
  extra: Partial<ShopifySectionField> = {},
): ShopifySectionField {
  return { key, reference: null, references: null, value, ...extra };
}

function node(type: string, fields: ShopifySectionField[], id = "n"): ShopifySectionMetaobject {
  return { fields, handle: id, id: `gid://shopify/Metaobject/${id}`, type };
}

function list(key: string, nodes: ShopifySectionMetaobject[]): ShopifySectionField {
  return field(key, null, { references: { nodes } });
}

describe("prose (Liquid RTE)", () => {
  const css = source("app/corbel-theme.css");

  it("colours links with the scheme's hover accent at regular weight", () => {
    expect(css).toContain("--tw-prose-links: var(--brand-hover, var(--brand));");
    expect(css).toMatch(/\.prose a:not\([^{]*\{\s*font-weight: 400;/);
    expect(css).toContain("text-underline-offset: 3px;");
  });

  it("gives every Corbel scheme the Liquid hover accent", () => {
    expect(css).toMatch(/:root[^{]*\{[^}]*--brand-hover: #6a5840;/);
    for (const [scheme, hex] of [
      ["scheme-1", "#6a5840"],
      ["scheme-4", "#785a36"],
      ["scheme-6", "#456634"],
    ]) {
      expect(css).toMatch(
        new RegExp(`\\[data-scheme="${scheme}"\\] \\{[^}]*--brand-hover: ${hex};`),
      );
    }
    const presets = source("app/presets.css");
    expect(presets.match(/--brand-hover: #[0-9a-f]{6};/g)?.length).toBe(
      presets.match(/--brand: /g)?.length,
    );
  });

  it("draws round bullets in the text colour and a regular-weight quote", () => {
    expect(css).toContain("--tw-prose-bullets: var(--tw-prose-body);");
    expect(css).toMatch(/\.prose blockquote \{[^}]*font-weight: 400;[^}]*padding: 1rem 1\.5rem;/);
    expect(css).toMatch(/\.prose blockquote > :last-child \{\s*margin-block-end: 0;/);
  });
});

describe("section subheading", () => {
  it("is 16px on phones and 18px from 750px, at 1.6", () => {
    const frame = source("components/sections/section-frame.tsx");
    expect(frame).toContain("max-w-140 text-base leading-[1.6]");
    expect(frame).toContain("min-[750px]:text-lg");
  });
});

describe("hero colour scheme and scrim colour", () => {
  const slide = (extra: ShopifySectionField[]) =>
    node(HERO_SLIDE_TYPE, [field("heading", "Our story"), ...extra], "slide");
  const hero = (extra: ShopifySectionField[], slideFields: ShopifySectionField[] = []) =>
    toHeroSection(node(HERO_SECTION_TYPE, [list("slides", [slide(slideFields)]), ...extra]))!;

  it("reads the section scheme, defaulting to scheme-1", () => {
    expect(hero([]).scheme).toBe("scheme-1");
    expect(hero([field("color_scheme", "scheme-4")]).scheme).toBe("scheme-4");
    expect(hero([field("color_scheme", "scheme-9")]).scheme).toBe("scheme-1");
  });

  it("keeps a hex overlay colour and drops anything else", () => {
    expect(hero([]).slides[0]?.overlayColor).toBeNull();
    expect(hero([], [field("overlay_color", "#000000")]).slides[0]?.overlayColor).toBe("#000000");
    expect(hero([], [field("overlay_color", "black")]).slides[0]?.overlayColor).toBeNull();
  });

  it("snaps the overlay colour to a black or white scrim with the opposite ink", () => {
    expect(scrimPair("#000000")).toEqual({ "--hero-ink": "#fff", "--hero-scrim": "#000" });
    expect(scrimPair("#6a5840")).toEqual({ "--hero-ink": "#fff", "--hero-scrim": "#000" });
    expect(scrimPair("#f0edea")).toEqual({ "--hero-ink": "#000", "--hero-scrim": "#fff" });
    expect(scrimPair("#fff")).toEqual({ "--hero-ink": "#000", "--hero-scrim": "#fff" });
  });

  it("puts the scheme on the hero wrapper", () => {
    const component = source("components/sections/hero-slideshow.tsx");
    expect(component.match(/data-scheme=\{section\.scheme\}/g)?.length).toBe(2);
  });
});

describe("badge icons", () => {
  it("draws every icon of the Liquid set", () => {
    expect(BADGE_ICONS).toHaveLength(56);
    for (const name of BADGE_ICONS) {
      const svg = renderToStaticMarkup(createElement(BadgeIcon, { name }));
      expect(svg, name).toMatch(
        /<svg[^>]*viewBox="0 0 24 24"[^>]*>.*<(path|circle|rect|line|polyline|ellipse)/,
      );
    }
  });

  const strip = (icon: string | null) =>
    toTrustStripSection(
      node(TRUST_STRIP_SECTION_TYPE, [
        list("items", [
          node(TRUST_ITEM_TYPE, [field("label", "Free delivery"), field("icon", icon)], "t"),
        ]),
      ]),
    )!;

  it("reads trust icons from the Liquid set and maps the old names onto it", () => {
    expect(strip("delivery").items[0]?.icon).toBe("delivery");
    expect(strip("shipping").items[0]?.icon).toBe("delivery");
    expect(strip("returns").items[0]?.icon).toBe("return");
    expect(strip("star").items[0]?.icon).toBe("award");
    expect(strip("lock").items[0]?.icon).toBe("shield");
    expect(strip("gift").items[0]?.icon).toBe("parcel");
    expect(strip("none").items[0]?.icon).toBeNull();
    // Before the Liquid set an unknown or missing icon drew the star; it keeps its replacement.
    expect(strip("nonsense").items[0]?.icon).toBe("award");
    expect(strip(null).items[0]?.icon).toBe("award");
  });

  it("draws the trust badge with the Liquid glyph", () => {
    const section: TrustStripSection = {
      eyebrow: "",
      heading: "",
      headerAlignment: "center",
      id: "s",
      items: [
        { description: "", icon: "delivery", id: "a", label: "Delivery" },
        { description: "", icon: null, id: "b", label: "Plain" },
      ],
      layout: "inline",
      paddingBottom: 0,
      paddingTop: 0,
      scheme: "scheme-1",
      subheading: "",
      type: "trust-strip",
    } as TrustStripSection;
    const html = renderToStaticMarkup(createElement(TrustStrip, { section }));
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html.match(/rounded-full/g)?.length).toBe(2);
    expect(html.match(/bg-brand\/10/g)?.length).toBe(1);
  });
});

describe("image with text", () => {
  const iwt = (extra: ShopifySectionField[]) =>
    toImageWithTextSection(
      node(IMAGE_WITH_TEXT_SECTION_TYPE, [field("heading", "Crafted to last"), ...extra]),
    )!;

  it("defaults to Liquid's landscape band and reads the portrait and square story layouts", () => {
    expect(iwt([]).imageRatio).toBe("landscape");
    expect(iwt([field("image_ratio", "portrait")]).imageRatio).toBe("portrait");
    expect(iwt([field("image_ratio", "square")]).imageRatio).toBe("square");
    expect(iwt([field("image_ratio", "wide")]).imageRatio).toBe("landscape");
  });

  it("sits the landscape layout on the scheme's stone band and frames portraits at 4:5", () => {
    const component = source("components/sections/image-with-text.tsx");
    expect(component).toMatch(/isPortrait\s+\?[\s\S]+?:\s+"bg-stone",/);
    expect(component).toContain('"aspect-4/5"');
    expect(component).toContain("min-[750px]:grid-cols-2 min-[750px]:gap-10");
    expect(component).toContain('"max-w-[32rem]"');
  });

  it("fills an empty media frame with the scheme surface, as Liquid, so it shows on the band", () => {
    const component = source("components/sections/image-with-text.tsx");
    expect(component).toContain('<ImagePlaceholder className="size-full bg-card" />');
    expect(component).toContain('"relative overflow-hidden bg-card"');
  });
});

describe("journal strip on phones", () => {
  const strip = (count: number, slots = count) =>
    renderToStaticMarkup(
      createElement(
        BlogCarousel,
        { count, label: "From the journal", slots },
        ...Array.from({ length: count }, (_, i) => createElement("li", { key: i }, `card ${i}`)),
      ),
    );
  const button = (html: string, label: string) =>
    html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ?? "";

  it("draws Liquid's arrows under the cards on the server, the first one inert", () => {
    const html = strip(3);
    expect(html).toContain('data-slot="blog-controls"');
    expect(button(html, "Previous slide")).toContain('aria-disabled="true"');
    expect(button(html, "Next slide")).toContain('aria-disabled="false"');
    expect(html).toContain("size-11");
  });

  it("keeps an edge arrow focusable, so keyboard focus does not drop to the page", () => {
    const html = strip(3);
    expect(button(html, "Previous slide")).not.toMatch(/ disabled=""/);
    expect(source("components/sections/blog-carousel.tsx")).toMatch(
      /if \(direction === -1 \? edges\.atStart : edges\.atEnd\) return;/,
    );
  });

  it("names the strip and ties the arrows to it", () => {
    const html = strip(3);
    const id = html.match(/<ul[^>]*id="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toMatch(/<ul[^>]*aria-label="From the journal"/);
    expect(button(html, "Previous slide")).toContain(`aria-controls="${id}"`);
    expect(button(html, "Next slide")).toContain(`aria-controls="${id}"`);
  });

  it("drops the arrows when the section asks for a single card", () => {
    expect(strip(1)).not.toContain("blog-controls");
  });

  it("keeps the arrow row the skeleton reserved when the blog has fewer cards", () => {
    const html = strip(1, 3);
    expect(html).toContain('data-slot="blog-controls"');
    expect(button(html, "Next slide")).toContain('aria-disabled="true"');
    expect(source("components/sections/blog-posts.tsx")).toContain("slots={section.articlesCount}");
  });

  it("shows one card per view below 750px and hides the arrows from 750px", () => {
    const styles = source("components/sections/section-styles.ts");
    expect(styles).toContain('BLOG_CARD = "w-full shrink-0 snap-start');
    expect(styles).toContain('BLOG_CONTROLS = "flex justify-center gap-3 min-[750px]:hidden"');
    expect(source("components/sections/blog-posts.tsx")).toContain("BLOG_CONTROLS");
  });
});
