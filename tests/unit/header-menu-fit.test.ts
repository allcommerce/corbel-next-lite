import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { fitHeaderMenu, MENU_FIT_SCRIPT } from "@/components/nav/menu-fit-measure";
import { HERO_UNDER_HEADER_CLASS } from "@/components/sections/hero-slideshow";
import { megaPromoAspectRatio } from "@/lib/menu";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const box = (width: number) => ({ getBoundingClientRect: () => ({ width }) });

/** A header row 1000px wide (24px padding each side), a 100px logo, 300px of icons and `items` menu items 32px apart. */
function stubHeader(items: number[], { desktop = true } = {}) {
  const attributes = new Set<string>();
  const list = { children: items.map(box) };
  const row = {
    clientWidth: 1000,
    firstElementChild: box(100),
    hasAttribute: (name: string) => attributes.has(name),
    querySelector: () => list,
    toggleAttribute: (name: string, force: boolean) => {
      if (force) attributes.add(name);
      else attributes.delete(name);
    },
  };
  const actions = { ...box(300), parentElement: row };
  vi.stubGlobal("document", { querySelector: () => actions });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: desktop }) });
  vi.stubGlobal("getComputedStyle", (element: unknown) =>
    element === list ? { columnGap: "32px" } : { paddingLeft: "24px", paddingRight: "24px" },
  );
  return attributes;
}

afterEach(() => vi.unstubAllGlobals());

// snippets/header-menu-fit.liquid: room = 1000 - 48 - 100 - 300 - 64 = 488px.
describe("header menu fit", () => {
  it("keeps one row while items and gaps fit the room", () => {
    const attributes = stubHeader([100, 100, 100, 100]); // 400 + 96 = 496 > 488
    expect(fitHeaderMenu(1)).toBe(true);
    expect(attributes.has("data-nav-row")).toBe(true);
    const fits = stubHeader([90, 90, 90, 90]); // 360 + 96 = 456
    expect(fitHeaderMenu(1)).toBe(false);
    expect(fits.has("data-nav-row")).toBe(false);
  });

  it("wraps earlier with a margin below 1 (the fallback-font pass), and never below 1024px", () => {
    stubHeader([80, 80, 80, 90]); // 330 + 96 = 426: fits 488, not 488 * 0.8 = 390.4
    expect(fitHeaderMenu(0.8)).toBe(true);
    expect(fitHeaderMenu(1)).toBe(false);
    stubHeader([300, 300, 300], { desktop: false });
    expect(fitHeaderMenu(1)).toBe(false);
  });

  it("inlines the same measurement for the first paint", () => {
    const attributes = stubHeader([100, 100, 100, 100]);
    new Function(MENU_FIT_SCRIPT)();
    expect(attributes.has("data-nav-row")).toBe(true);
    expect(MENU_FIT_SCRIPT).toMatch(/\)\(0\.88\);$/);
    expect(MENU_FIT_SCRIPT).not.toContain("addEventListener");
  });

  it("re-fits from a client component on mount, resize and font load, removing its listener", () => {
    const fit = read("components/nav/menu-fit.tsx");
    expect(fit).toContain('window.addEventListener("resize", onResize)');
    expect(fit).toContain('window.removeEventListener("resize", onResize)');
    expect(fit).toContain("if (active && !headerMenuWraps()) fitHeaderMenu(1)");
    expect(read("components/nav/index.tsx")).toContain("<HeaderMenuFit />");
  });

  it("lays the row as Liquid's .header--nav-row: a 44px logo row, then the menu 48px tall under a hairline", () => {
    const nav = read("components/nav/index.tsx");
    expect(nav).toContain(
      "lg:data-nav-row:h-auto lg:data-nav-row:flex-wrap lg:data-nav-row:gap-y-0",
    );
    expect(nav).toContain("lg:in-data-nav-row:h-11");
    expect(nav).toContain("suppressHydrationWarning");
    expect(read("components/nav/desktop-menu.tsx")).toContain(
      "lg:in-data-nav-row:order-last lg:in-data-nav-row:min-h-12 lg:in-data-nav-row:basis-full lg:in-data-nav-row:border-t",
    );
  });

  it("pulls an overlay hero up by the two-row header (44 + 48px), not the one-row 64px", () => {
    expect(HERO_UNDER_HEADER_CLASS).toContain("-mt-[calc(4rem+1px+env(safe-area-inset-top,0px))]");
    expect(HERO_UNDER_HEADER_CLASS).toContain(
      "lg:[body:has([data-nav-row])_&]:-mt-[calc(5.75rem+1px+env(safe-area-inset-top,0px))]",
    );
    expect(read("components/sections/hero-slideshow.tsx")).toContain(
      "className={HERO_UNDER_HEADER_CLASS}",
    );
  });
});

// component-mega-menu.css: the default banner promo is a 16:9 frame at most 110px tall.
describe("mega promo banner", () => {
  it("defaults to Liquid's banner ratio, capped at 110px", () => {
    expect(megaPromoAspectRatio({ image: null, imageRatio: "banner" })).toBe("16 / 9");
    expect(read("lib/shopify/transforms/sections/index.ts")).toContain(
      'oneOf(fields, "image_ratio", MEGA_MENU_IMAGE_RATIOS, "banner")',
    );
    expect(read("components/nav/mega-panel.tsx")).toContain(
      'maxHeight: megaMenu.imageRatio === "banner" ? 110 : undefined',
    );
  });
});

// component-header.css .header__actions: 44px tracks with no gap; the last one ends at the content edge.
describe("header icon tracks", () => {
  it("gives every icon a whole 44px track, none overhanging its neighbour or the content edge", () => {
    const actions = read("components/nav/index.tsx");
    expect(actions).toContain(
      'className="ml-auto flex shrink-0 items-center" data-slot="header-actions"',
    );
    for (const file of [
      "account",
      "cart",
      "cart-client",
      "color-mode-toggle",
      "mobile-menu",
      "search-modal",
    ]) {
      const source = read(`components/nav/${file}.tsx`);
      expect(source, file).toContain("size-11");
      expect(source, file).not.toContain("-m-3");
    }
  });
});
