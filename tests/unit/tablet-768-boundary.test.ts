import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

// Liquid's phone layouts run through 768px (`max-width: 768px` / `min-width: 769px`); Tailwind's `md` starts at 768, and
// Tailwind v4's `max-[N]` is `not (min-width: N)`, so "through 768px" is `max-[769px]`.
const NAMED_MD = /(?<![\w-])(?:max-)?md:|max-\[768px\]:/;

describe("768px boundary", () => {
  it.each([
    "components/nav/mobile-bottom-nav.tsx",
    "components/action-bar/index.tsx",
    "components/back-to-top/index.tsx",
    "components/cart/empty-state.tsx",
    "components/cart/line-item.tsx",
    "components/cart/cart-page.tsx",
  ])("%s switches at 768/769px, not Tailwind's md", (path) => {
    expect(source(path)).not.toMatch(NAMED_MD);
  });

  it("shows the bottom tab bar and its 64px spacer through 768px", () => {
    const nav = source("components/nav/mobile-bottom-nav.tsx");
    expect(nav.match(/min-\[769px\]:hidden/g)).toHaveLength(2);
  });

  it("lifts the action bar and back-to-top over the tab bar through 768px", () => {
    for (const path of ["components/action-bar/index.tsx", "components/back-to-top/index.tsx"]) {
      expect(source(path)).toContain(
        "max-[769px]:[body:has([data-slot=mobile-bottom-nav][data-hidden=false])",
      );
    }
  });

  it("pads the empty cart 64px through 768px, 96px from 769px", () => {
    expect(source("components/cart/empty-state.tsx")).toContain(
      "py-16 text-center min-[769px]:py-24",
    );
  });

  it("draws cart lines as table rows, with column heads, only from 769px", () => {
    const line = source("components/cart/line-item.tsx");
    const page = source("components/cart/cart-page.tsx");
    for (const file of [line, page]) {
      expect(file).toContain(
        "min-[769px]:grid min-[769px]:grid-cols-[minmax(0,1fr)_140px_auto_100px]",
      );
    }
    expect(line).toContain("min-[481px]:size-22 min-[769px]:size-25");
    expect(line).toContain("max-[769px]:size-11");
    expect(page).toContain("uppercase min-[769px]:grid");
  });

  it("puts the cart summary beside the lines from 1025px, as Liquid's cart layout", () => {
    expect(source("components/cart/cart-page.tsx")).toContain(
      "grid gap-8 min-[1025px]:grid-cols-[minmax(0,1fr)_380px] min-[1025px]:gap-10",
    );
  });
});
