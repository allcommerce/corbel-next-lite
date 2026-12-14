import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DesktopMenu } from "@/components/nav/desktop-menu";
import { currentBottomNavTab } from "@/lib/bottom-nav";
import { shopConfig } from "@/lib/config";
import type { MenuItem } from "@/lib/menu/types";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const lineWith = (file: string, needle: string) =>
  file.split("\n").find((line) => line.includes(needle)) ?? "";

describe("page shell", () => {
  const layout = source("app/[locale]/layout.tsx");
  const main = layout.slice(layout.indexOf("<main"), layout.indexOf(">", layout.indexOf("<main")));

  it("holds the footer below the fold only while a route skeleton streams, so short pages end like Liquid's", () => {
    expect(main).not.toMatch(/"[^"]*(?<![\w:\]-])min-h-dvh/);
    expect(main).toContain("has-[[data-route-skeleton]]:min-h-dvh");
    // React's pending-boundary marker: search fallbacks carry no route-skeleton marker.
    expect(main).toContain("has-[template[id^='B:']]:min-h-dvh");
  });

  it("ignores aria-busy, which cart lines, the summary and button spinners set during ordinary interactions", () => {
    expect(main).not.toContain("aria-busy");
    expect(lineWith(source("components/footer/index.tsx"), "_&]:invisible")).not.toContain(
      "aria-busy",
    );
  });

  it("marks every route-level skeleton root, and no in-page busy state", () => {
    for (const [file, root] of [
      ["components/cart/cart-page.tsx", "<CartPageFrame aria-busy"],
      [
        "components/collections/collection-page.tsx",
        '<Page aria-busy="true" className="pt-0 pb-10 min-[750px]:pb-20"',
      ],
      [
        "components/blog/article-page.tsx",
        '<div aria-busy="true" className="pb-12 min-[750px]:pb-18 min-[990px]:pb-24"',
      ],
      [
        "components/blog/blog-index.tsx",
        '<div aria-busy="true" className="pb-8 min-[750px]:pb-12 min-[990px]:pb-16"',
      ],
      ["components/content/rich-text-page.tsx", '<Page aria-busy="true"'],
      ["app/[locale]/account/(authenticated)/orders/[id]/page.tsx", '<div aria-busy="true"'],
    ]) {
      expect(lineWith(source(file), root), file).toContain("data-route-skeleton");
    }
    // The PDP skeleton grid wraps its attributes over several lines.
    const pdp = source("components/product-detail/product-detail-section.tsx");
    const pdpSkeleton = pdp.slice(pdp.indexOf("export function ProductDetailSkeleton"));
    expect(pdpSkeleton.slice(0, pdpSkeleton.indexOf('data-slot="pdp-grid"'))).toContain(
      "data-route-skeleton",
    );
    for (const file of [
      "components/cart/line-item.tsx",
      "components/cart/summary.tsx",
      "components/collections/filters.tsx",
      "components/product-detail/buy-buttons.tsx",
    ]) {
      expect(source(file), file).not.toContain("data-route-skeleton");
    }
  });

  it("keeps the footer invisible while a skeleton streams, so content landing short never moves it into view", () => {
    const footer = source("components/footer/index.tsx");
    expect(lineWith(footer, '"bg-background text-foreground')).toContain(
      "[body:has(main_[data-route-skeleton])_&]:invisible",
    );
    expect(lineWith(footer, '"bg-background text-foreground')).toContain(
      "[body:has(main_template[id^='B:'])_&]:invisible",
    );
  });
});

describe("drawers", () => {
  const sheet = source("components/ui/sheet.tsx");

  it("cover a phone screen and take Liquid's min(420px, 90vw) from 769px", () => {
    for (const side of ['side === "right"', 'side === "left"']) {
      const rule = sheet.slice(
        sheet.indexOf(side),
        sheet.indexOf("side ===", sheet.indexOf(side) + 1),
      );
      expect(rule).toContain("w-full");
      expect(rule).toContain("min-[769px]:w-[min(420px,90vw)]");
      expect(rule).not.toContain("w-[calc(100%-2.5rem)]");
    }
  });

  it("draw the menu drawer full width below the desktop menu, on the page colour", () => {
    const menu = source("components/nav/mobile-menu.tsx");
    const start = menu.indexOf("<SheetContent");
    const content = menu.slice(start, menu.indexOf(">", start));
    expect(content).toContain("bg-background");
    expect(content).toContain("min-[769px]:w-full");
  });
});

describe("menu drawer utility rows", () => {
  const menu = source("components/nav/mobile-menu.tsx");

  it("lists Theme, Account and Cart as Liquid's rows", () => {
    expect(source("components/nav/color-mode-toggle.tsx")).toContain(">Theme<");
    expect(menu).toContain(">Account<");
    expect(menu).toContain(">Cart<");
  });

  it("names the cart row by its visible text, with the count read out as items like the bottom nav", () => {
    const row = menu.slice(menu.indexOf("function CartRow"));
    expect(row.slice(0, row.indexOf("<CartGlyph"))).not.toContain("aria-label");
    expect(row).toContain('<span className="sr-only"> items</span>');
  });
});

describe("header over a hero", () => {
  const css = source("app/corbel-theme.css");
  const rule = css.slice(css.indexOf("body:has([data-header-overlay]"));
  const block = rule.slice(0, rule.indexOf("}"));

  it("lays Liquid's flat 55% black band behind the bar, not a fading gradient", () => {
    expect(block).toContain("--background: rgb(0 0 0 / 0.55)");
    expect(source("components/sections/hero-slideshow.tsx")).not.toContain("after:from-black/45");
  });

  it("keeps the band while a menu is hovered or focused, as Liquid does", () => {
    expect(rule.slice(0, rule.indexOf("{"))).not.toContain(":hover");
    expect(rule.slice(0, rule.indexOf("{"))).not.toContain(":focus-within");
  });

  it("gives open menu panels the header scheme back, so they never turn transparent", () => {
    const desktop = source("components/nav/desktop-menu.tsx");
    expect(desktop).toMatch(
      /data-scheme=\{shopConfig\.header\.colorScheme\}[\s\S]{0,200}id=\{panelId\}/,
    );
  });
});

describe("mobile bottom nav", () => {
  const nav = source("components/nav/mobile-bottom-nav.tsx");

  it("is 56px of tabs plus its border, as Liquid's 57px bar", () => {
    expect(nav).not.toContain('"flex h-16 items-stretch"');
    expect(nav).toMatch(/TAB_CLASS =\s+"[^"]*min-h-14/);
  });

  it("marks the current tab in the accent colour on full-strength ink", () => {
    const tab = nav.slice(
      nav.indexOf("const TAB_CLASS"),
      nav.indexOf(";", nav.indexOf("const TAB_CLASS")),
    );
    expect(tab).toContain("aria-[current=page]:text-brand");
    expect(tab).not.toContain("text-muted-foreground");
  });

  it("marks the cart tab on the cart page", () => {
    expect(currentBottomNavTab("/cart")).toBe("cart");
    expect(currentBottomNavTab("/cartography")).toBeNull();
  });

  it("reads the public path through the proxy's locale rewrite", () => {
    expect(currentBottomNavTab("/en-US/cart")).toBe("cart");
    expect(currentBottomNavTab("/en-US")).toBe("home");
    expect(currentBottomNavTab("/en-US/search")).toBe("search");
  });
});

describe("back to top", () => {
  it("sits at Liquid's bottom-right, 32px in", () => {
    const button = source("components/back-to-top/index.tsx");
    expect(button).toContain('"end-8"');
    expect(button).toContain("bottom-[calc(env(safe-area-inset-bottom,0px)+2rem)]");
    expect(button).not.toContain("left-5");
  });
});

describe("footer", () => {
  const footer = source("components/footer/index.tsx");

  it("draws text-column links in the scheme accent, as Liquid's .footer__text a", () => {
    const visit = footer.slice(footer.indexOf("function FooterVisitColumn"));
    expect(visit).toContain("text-brand");
  });

  it("ends with copyright and Powered by Shopify, then the meta group, without policy links", () => {
    expect(footer).toContain("Powered by Shopify");
    expect(footer).not.toContain('aria-label="Store policies"');
  });

  it("pads like Liquid's footer: 64px top scaled by the section scale, 32px bottom", () => {
    expect(footer).toContain("pt-8 pb-8 min-[750px]:pt-12 min-[990px]:pt-16");
  });
});

describe("desktop dropdown", () => {
  const leaf = (id: string, title: string, items: MenuItem[] = []): MenuItem => ({
    id,
    image: null,
    items,
    title,
    url: `/collections/${id}`,
  });
  const shop = leaf("shop", "Shop", [
    leaf("seating", "Seating", [leaf("sofas", "Sofas"), leaf("chairs", "Chairs")]),
    leaf("decor", "Decor"),
  ]);
  const html = renderToStaticMarkup(createElement(DesktopMenu, { items: [shop], megaPanels: {} }));

  it("lists second-level links and puts third-level links in a flyout beside their parent", () => {
    expect(html).toContain(">Seating<");
    expect(html).toContain(">Decor<");
    expect(html).toMatch(/aria-label="Seating"[^>]*data-flyout="seating"/);
    expect(html).toMatch(/data-flyout="seating"[\s\S]*>Sofas<[\s\S]*>Chairs</);
  });

  it("keeps the panel on the header's own scheme setting, as Liquid's .header__dropdown", () => {
    expect(shopConfig.header.colorScheme).toBe("scheme-1");
    expect(html).toContain(`data-scheme="${shopConfig.header.colorScheme}"`);
    expect(source("components/nav/desktop-menu.tsx")).not.toMatch(/data-scheme="scheme-\d"/);
    const nav = source("components/nav/index.tsx");
    expect(
      nav.slice(
        nav.lastIndexOf("<div", nav.indexOf('id="nav-outer"')),
        nav.indexOf('id="nav-outer"'),
      ),
    ).toContain("data-scheme={shopConfig.header.colorScheme}");
  });

  it("opens a branch's flyout on the first touch or keyboard click and follows the link on the next, as Liquid's flyout", () => {
    const menu = source("components/nav/desktop-menu.tsx");
    const panel = menu.slice(menu.indexOf("function DropdownPanel"));
    expect(panel).toContain("onPointerDown");
    expect(panel).toContain("megaTriggerClickAction(");
    expect(panel).toContain("event.preventDefault()");
    // The opening click must not reach the panel, which closes on any link click; Next's Link
    // prevents default on every client navigation, so defaultPrevented cannot tell them apart.
    expect(panel).toContain("event.stopPropagation()");
    expect(
      menu.slice(menu.indexOf("const onPanelClick"), menu.indexOf("function DropdownPanel")),
    ).not.toContain("defaultPrevented");
  });
});
