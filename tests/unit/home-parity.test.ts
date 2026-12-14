import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { getHotspotCrop } from "@/lib/sections";
import {
  HERO_SECTION_TYPE,
  HERO_SLIDE_TYPE,
  toHeroSection,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

function field(key: string, value: string | null): ShopifySectionField {
  return { key, reference: null, references: null, value };
}

function heroWith(slideFields: ShopifySectionField[]) {
  const slide: ShopifySectionMetaobject = {
    fields: [field("heading", "Designed for living"), ...slideFields],
    handle: "s1",
    id: "gid://shopify/Metaobject/s1",
    type: HERO_SLIDE_TYPE,
  };
  return toHeroSection({
    fields: [{ key: "slides", reference: null, references: { nodes: [slide] }, value: null }],
    handle: "hero",
    id: "gid://shopify/Metaobject/hero",
    type: HERO_SECTION_TYPE,
  });
}

describe("hero slide overlay style", () => {
  it("reads the box style", () => {
    expect(heroWith([field("overlay_style", "box")])?.slides[0].overlayStyle).toBe("box");
  });

  // Every Corbel slide uses the light scrim, and slides saved before the field existed have none.
  it("falls back to the scrim", () => {
    expect(heroWith([])?.slides[0].overlayStyle).toBe("scrim");
    expect(heroWith([field("overlay_style", "fog")])?.slides[0].overlayStyle).toBe("scrim");
  });

  it("paints scrim slides with the page's ink, not white over a dark gradient", () => {
    const hero = source("components/sections/hero-slideshow.tsx");
    expect(hero).not.toContain("from-black to-transparent");
    expect(hero).toContain("overlayStyle");
    expect(hero).toMatch(/round\(l\)/);
  });

  it("puts the arrows on the slide's sides and the dots in a centred pill", () => {
    const carousel = source("components/sections/hero-carousel.tsx");
    expect(carousel).toContain("start-6");
    expect(carousel).toContain("end-6");
    expect(carousel).toContain("-translate-x-1/2");
    expect(carousel).toContain("rounded-full bg-black/45");
  });
});

describe("section header", () => {
  const frame = source("components/sections/section-frame.tsx");
  const styles = source("components/sections/section-styles.ts");

  it("sizes the heading like Liquid's section header", () => {
    expect(frame).toContain("SECTION_HEADING");
    expect(styles).toMatch(/SECTION_HEADING =[^;]*font-heading text-\[clamp\(2rem,3vw,2\.5rem\)\]/);
    expect(styles).not.toContain("text-[clamp(1.5rem,6vw,2rem)]");
    expect(styles).toMatch(/SECTION_HEADING =[^;]*font-normal/);
  });

  // corbel-theme.css sets `.font-heading` line-height to var(--tw-leading, 1.2), so a plain `leading-*` utility wins without `!`.
  it("keeps Liquid's heading line heights against the global 1.2", () => {
    expect(styles).toMatch(/SECTION_HEADING =[^;]*leading-\[1\.15\] /);
    expect(source("components/sections/hero-slideshow.tsx")).toContain(
      "leading-[1.08] font-normal",
    );
    expect(source("components/sections/editorial-collage.tsx")).toContain(
      "leading-[1.15] font-normal",
    );
    expect(source("components/blog/article-card.tsx")).toContain("leading-[1.25] font-normal");
    expect(source("components/sections/collection-grid.tsx")).toContain(
      "font-heading text-2xl leading-[1.2]",
    );
  });

  it("leaves 64px under the header (32px on phones)", () => {
    expect(frame).toMatch(/gap-8 [^"]*min-\[641px\]:gap-16/);
  });

  it("trims the subheading's last line to the baseline, as Liquid trims the header's last child", () => {
    expect(frame).toMatch(/max-w-140 [^"]*\[text-box:trim-end_cap_alphabetic\]/);
  });
});

describe("home sections", () => {
  it("lays Shop by room out as Liquid's bento and phone scroller", () => {
    const grid = source("components/sections/collection-grid.tsx");
    expect(grid).toContain("min-[1025px]:grid-cols-[1.4fr_1fr]");
    expect(grid).toContain("min-[1025px]:auto-rows-[290px]");
    expect(grid).toContain("basis-[280px]");
    expect(grid).toContain("snap-x");
  });

  it("keeps the materials image at 4:3 beside a 5fr text column", () => {
    const iwt = source("components/sections/image-with-text.tsx");
    expect(iwt).toContain("min-[1025px]:aspect-4/3");
    expect(iwt).toContain("min-[1025px]:grid-cols-[minmax(360px,5fr)_7fr]");
    expect(iwt).not.toContain("min-[1025px]:aspect-(--image-ratio,4/3)");
  });

  it("captions collage images below the frame and italicises the quote", () => {
    const collage = source("components/sections/editorial-collage.tsx");
    expect(collage).toContain("min-[1025px]:grid-cols-[1.4fr_1fr]");
    expect(collage).toContain("min-[1025px]:row-span-2");
    expect(collage).toContain("italic");
    expect(collage).not.toContain("from-black/50");
  });

  it("sets trust items beside a round icon badge", () => {
    const trust = source("components/sections/trust-strip.tsx");
    expect(trust).toContain("rounded-full");
    expect(trust).toContain("bg-brand/10 text-brand");
    expect(trust).toContain("min-[750px]:size-16");
  });

  it("rounds images and zooms them by 4% on hover", () => {
    for (const path of [
      "components/sections/collection-grid.tsx",
      "components/sections/image-with-text.tsx",
      "components/sections/hotspot.tsx",
    ]) {
      expect(source(path), path).toContain("MEDIA_RADIUS");
    }
    const styles = source("components/sections/section-styles.ts");
    expect(styles).toContain('MEDIA_RADIUS = "rounded-media"');
    expect(styles).toContain("group-hover:scale-[1.04]");
    expect(source("components/sections/collection-grid.tsx")).toContain("HOVER_ZOOM");
  });

  it("switches to the desktop layouts above 1024px, as Liquid does", () => {
    for (const path of [
      "components/sections/collection-grid.tsx",
      "components/sections/editorial-collage.tsx",
      "components/sections/featured-collection.tsx",
      "components/sections/image-with-text.tsx",
    ]) {
      expect(source(path), path).not.toMatch(/(^|[\s"])lg:/);
    }
    const featured = source("components/sections/featured-collection.tsx");
    expect(featured).toContain(
      "gap-x-3 gap-y-(--card-row-gap) [--card-row-gap:2.5rem] min-[641px]:gap-x-4 min-[1025px]:gap-x-5 min-[1025px]:[--card-row-gap:3rem]",
    );
  });

  it("sets View all Liquid's footer margin below the cards: 32px to 640px, 48px above", () => {
    const featured = source("components/sections/featured-collection.tsx");
    expect(featured).toMatch(/<div className="grid gap-8 min-\[641px\]:gap-12">\s*<Suspense/);
  });

  it("spaces journal cards like Liquid's blog grid", () => {
    const grid = source("components/sections/section-styles.ts");
    expect(grid).toMatch(/min-\[750px\]:grid /);
    expect(grid).toContain("min-[750px]:gap-8");
    expect(grid).toContain("min-[990px]:grid-cols-3");
    const card = source("components/blog/article-card.tsx");
    expect(card).toContain("group grid content-start gap-5");
    expect(card).toContain("group-hover:scale-[1.04]");
    expect(card).toContain("leading-[1.25] font-normal");
  });
});

describe("getHotspotCrop", () => {
  it("matches the Liquid demo's phone crop for the Shop the room image", () => {
    const crop = getHotspotCrop(1800 / 1013, [36, 62, 37, 16, 45]);
    expect(crop?.ratio).toBeCloseTo(0.9293, 2);
    expect(crop?.objectX).toBeCloseTo(26.95, 0);
    expect(crop?.xs[0]).toBeCloseTo(44.26, 0);
    expect(crop?.xs[1]).toBeCloseTo(94.0, 0);
  });

  it("never crops narrower than 4:5", () => {
    expect(getHotspotCrop(16 / 9, [50, 51])?.ratio).toBeCloseTo(0.8, 5);
  });

  it("keeps the whole image when the markers span it", () => {
    expect(getHotspotCrop(16 / 9, [2, 98])).toBeNull();
    expect(getHotspotCrop(16 / 9, [])).toBeNull();
    expect(getHotspotCrop(0.8, [50])).toBeNull();
  });
});
