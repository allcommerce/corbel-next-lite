import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return name.endsWith(".tsx") ? [path] : [];
  });
}

// Liquid's sprite (snippets/icon-sprite.liquid) strokes every line icon at --icon-stroke-width: 1.25 with
// vector-effect="non-scaling-stroke", so the line is 1.25 screen px at 14, 22 or 48px.
describe("line icons", () => {
  it("default every lucide icon to a 1.25px non-scaling stroke", () => {
    expect(read("app/[locale]/layout.tsx")).toContain(
      "<LucideProvider nonScalingStroke strokeWidth={1.25}>",
    );
  });

  it("leave the stroke to that default at every call site", () => {
    const overrides = [...sources("components"), ...sources("app")]
      .filter((path) => read(path).includes('from "lucide-react"'))
      .filter((path) => !/(layout|category-sheet)\.tsx$/.test(path))
      .flatMap((path) =>
        [...read(path).matchAll(/strokeWidth=\{([\d.]+)\}/g)]
          .map((match) => match[1])
          .filter((value) => value !== "0")
          .map((value) => `${path}: ${value}`),
      );
    expect(overrides).toEqual([
      expect.stringMatching(/frequently-bought-together-client\.tsx: 1\.5$/),
      expect.stringMatching(/global-error\.tsx: 1\.25$/),
    ]);
  });

  it("draw the hand-written toolbar glyph with a non-scaling stroke too", () => {
    const source = read("components/collections/grid-density-toggle.tsx");
    expect(source).toContain("strokeWidth={1.25}");
    expect(source).toContain('vectorEffect="non-scaling-stroke"');
  });
});

describe("cart glyph", () => {
  it("is Liquid's icon-cart: a square bag with the handle inside", () => {
    const glyph = read("components/ui/cart-glyph.tsx");
    expect(glyph).toContain('d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"');
    expect(glyph).toContain('d="M3 6h18"');
    expect(glyph).toContain('d="M16 10a4 4 0 0 1-8 0"');
  });

  it("replaces the arched handbag in the header, bottom nav, menu and empty cart", () => {
    for (const path of [
      "components/cart/empty-state.tsx",
      "components/nav/cart-client.tsx",
      "components/nav/cart.tsx",
      "components/nav/mobile-bottom-nav.tsx",
      "components/nav/mobile-menu.tsx",
    ]) {
      const source = read(path);
      expect(source, path).toContain("<CartGlyph");
      expect(source, path).not.toMatch(/HandbagIcon|ShoppingBagIcon/);
    }
  });
});

describe("brand glyphs", () => {
  const glyphs = read("components/ui/brand-glyph.tsx");

  it("are Liquid's sprite paths: the plain f and the outlined X", () => {
    expect(glyphs).toContain(
      '"M9.198 21.5h4v-8.01h3.604l.396-3.98h-4V7.5a1 1 0 0 1 1-1h3v-4h-3a5 5',
    );
    expect(glyphs).toContain('"M13.808 10.469 20.88 2h-1.676l-6.142 7.353L8.158 2H2.5l7.418 11.12');
    expect(glyphs).toContain('"M12 2C6.477 2 2 6.477 2 12c0 4.237 2.636 7.855 6.356 9.312');
  });

  it("draw the footer social row and both share rows", () => {
    for (const path of [
      "components/blog/article-share.tsx",
      "components/footer/social-links.tsx",
      "components/product-detail/product-share.tsx",
    ]) {
      const source = read(path);
      expect(source, path).toContain("<BrandGlyph");
      expect(source, path).not.toContain("<path d=");
    }
  });

  // Liquid .footer__social-link .icon: 45% of the 44px button, 19.8px.
  it("draws the footer glyphs at 45% of their button", () => {
    expect(read("components/footer/social-links.tsx")).toContain(
      'BrandGlyph className="size-[calc(2.75rem*0.45)]"',
    );
  });
});

describe("product trust row", () => {
  it("draws Easy returns as Liquid's shield with a check", () => {
    const badges = read("components/product-detail/trust-badges.tsx");
    expect(badges).toContain('d="M12 3l7 2.8v5.7c0 4.4-2.9 7.7-7 9.5-4.1-1.8-7-5.1-7-9.5V5.8Z"');
    expect(badges).toContain('d="M9.25 12l2 2 3.5-3.5"');
  });
});
