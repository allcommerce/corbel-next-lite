import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CollectionScroller } from "@/components/sections/collection-grid-client";
import { HeroCarousel } from "@/components/sections/hero-carousel";
import { collectionScrollerOverflows, hotspotCardOpensStart } from "@/lib/sections";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const LABELS = {
  carousel: "Featured",
  goTo: "Go to slide {n}",
  next: "Next slide",
  pause: "Pause",
  play: "Play",
  previous: "Previous slide",
  slideOf: "{current} of {total}",
};

function heroArrowClass(showPagination: boolean): string {
  const html = renderToStaticMarkup(
    createElement(HeroCarousel, {
      autoplay: false,
      autoplayInterval: 5,
      labels: LABELS,
      pauseOnHover: false,
      showArrows: true,
      showPagination,
      slides: [createElement("p", { key: 1 }, "one"), createElement("p", { key: 2 }, "two")],
      transition: "fade",
    }),
  );
  return /<button aria-label="Next slide" class="([^"]*)"/.exec(html)?.[1] ?? "";
}

describe("hero arrows on phones", () => {
  it("stay reachable below 750px when there are no dots to tap", () => {
    expect(heroArrowClass(false)).not.toMatch(/(^| )(hidden|max-\[750px\]:hidden)( |$)/);
  });

  it("hide below 750px when the dots are there, as Liquid does", () => {
    expect(heroArrowClass(true)).toMatch(/(^| )max-\[750px\]:hidden( |$)/);
  });
});

describe("hotspot card direction", () => {
  it("opens toward the start when the marker sits past the middle of what is shown", () => {
    expect(hotspotCardOpensStart(61.5)).toBe(true);
    expect(hotspotCardOpensStart(45)).toBe(false);
  });

  it("decides the phone-crop direction from the cropped position", () => {
    const image = source("components/sections/hotspot-image.tsx");
    expect(image).toContain("hotspotCardOpensStart(open.xCrop ?? open.x)");
    expect(image).toContain("hotspotCardOpensStart(open.x)");
  });
});

describe("hero scrim fallback", () => {
  it("sets a plain scheme colour first and the relative colours only where supported", () => {
    const hero = source("components/sections/hero-slideshow.tsx");
    expect(hero).toContain("[--hero-scrim:var(--background)]");
    expect(hero).toContain("[--hero-ink:var(--foreground)]");
    expect(hero).toContain(
      "supports-[color:oklch(from_red_round(l)_0_0)]:[--hero-scrim:oklch(from_var(--background)_round(l)_0_0)]",
    );
    expect(hero).toMatch(
      /supports-\[color:oklch\(from_red_round\(l\)_0_0\)\]:\[--hero-ink:oklch\(from_var\(--foreground\)/,
    );
    expect(hero).not.toMatch(/(^|[\s"])\[--hero-(scrim|ink):oklch/);
  });
});

describe("collection scroller buttons", () => {
  it("knows three or more 280px tiles overflow up to 768px and one never does", () => {
    expect(collectionScrollerOverflows(3)).toBe(true);
    expect(collectionScrollerOverflows(1)).toBe(false);
    expect(collectionScrollerOverflows(2)).toBeNull();
  });

  const render = (count: number) =>
    renderToStaticMarkup(
      createElement(CollectionScroller, {
        children: Array.from({ length: count }, (_, index) =>
          createElement("li", { key: index }, index),
        ),
        className: "",
        count,
        label: "Rooms",
        nextLabel: "Next",
        previousLabel: "Previous",
      }),
    );

  it("server-renders an enabled next button only when the tiles surely overflow", () => {
    expect(render(3)).toMatch(/<button aria-label="Next" class="[^"]*" type="button">/);
    expect(render(2)).toMatch(/<button aria-label="Next" class="[^"]*" disabled="" type="button">/);
    expect(render(1)).not.toContain('aria-label="Next"');
  });
});

describe("trust strip and hotspot breakpoints", () => {
  // Tailwind's max-[Npx] means width < N, so Liquid's max-width:749px is max-[750px].
  it("covers Liquid's max-width breakpoints inclusively", () => {
    for (const path of [
      "components/sections/editorial-collage.tsx",
      "components/sections/hero-carousel.tsx",
      "components/sections/hotspot.tsx",
      "components/sections/hotspot-image.tsx",
      "components/sections/trust-strip.tsx",
    ]) {
      expect(source(path), path).not.toMatch(/max-\[(749|640)px\]:/);
    }
  });

  it("uses Liquid's breakpoints instead of Tailwind's lg", () => {
    for (const path of [
      "components/sections/trust-strip.tsx",
      "components/sections/hotspot-image.tsx",
    ]) {
      expect(source(path), path).not.toMatch(/(^|[\s"])lg:/);
    }
    const trust = source("components/sections/trust-strip.tsx");
    expect(trust).toContain("min-[641px]:gap-6 min-[769px]:gap-8");
    expect(trust).toContain('"min-[769px]:grid-flow-col min-[769px]:auto-cols-fr');
  });
});
