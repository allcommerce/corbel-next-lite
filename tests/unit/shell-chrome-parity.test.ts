import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { DesktopMenu, isCurrentMenuUrl } from "@/components/nav/desktop-menu";
import type { MenuItem } from "@/lib/menu/types";

vi.mock("next/navigation", () => ({ usePathname: () => "/en-US/collections" }));

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const lineWith = (file: string, needle: string) =>
  file.split("\n").find((line) => line.includes(needle)) ?? "";

describe("header", () => {
  const nav = source("components/nav/index.tsx");

  it("draws a 1px rule in the border colour under the header; the overlay header turns it transparent", () => {
    expect(lineWith(nav, "sticky top-0")).toMatch(/\bborder-b border-border\b/);
    const theme = source("app/corbel-theme.css");
    const overlay = theme.slice(theme.indexOf("body:has([data-header-overlay]"));
    expect(overlay.slice(0, overlay.indexOf("}"))).toContain("--border: transparent;");
  });

  it("fills the cart count with the scheme accent, and with the band ink over a hero", () => {
    const theme = source("app/corbel-theme.css");
    expect(theme).toMatch(
      /:root,\s*\[data-scheme\] \{[^}]*--count-badge: var\(--brand\);[^}]*--count-badge-foreground: var\(--brand-foreground\);/,
    );
    expect(theme).not.toMatch(/:root\[data-theme="dark"\] \{[^}]*--count-badge/);
    const overlay = theme.slice(theme.indexOf("body:has([data-header-overlay]"));
    expect(overlay.slice(0, overlay.indexOf("}"))).toContain("--count-badge: #ffffff;");
    expect(lineWith(source("components/nav/cart-client.tsx"), "rounded-full")).toContain(
      "bg-(--count-badge)",
    );
  });
});

describe("current menu item", () => {
  it("matches the public path, ignoring the locale rewrite and a trailing slash", () => {
    expect(isCurrentMenuUrl("/collections", "/collections")).toBe(true);
    expect(isCurrentMenuUrl("/collections", "/en-US/collections/")).toBe(true);
    expect(isCurrentMenuUrl("/collections", "/collections/all")).toBe(false);
    expect(isCurrentMenuUrl("/", "/en-US")).toBe(true);
    expect(isCurrentMenuUrl("#", "/")).toBe(false);
    expect(isCurrentMenuUrl("/collections", null)).toBe(false);
  });

  it("is marked aria-current and set at weight 500 with an underline, as Liquid's header__nav-link", () => {
    const items: MenuItem[] = [
      { id: "shop", image: null, items: [], title: "Shop", url: "/collections/all" },
      { id: "collections", image: null, items: [], title: "Collections", url: "/collections" },
    ];
    const html = renderToStaticMarkup(createElement(DesktopMenu, { items, megaPanels: {} }));
    expect(html).toMatch(/<a [^>]*aria-current="page"[^>]*>Collections</);
    expect(html).not.toMatch(/<a [^>]*aria-current="page"[^>]*>Shop</);
    const dropdown: MenuItem = {
      id: "journal",
      image: null,
      items: [{ id: "styling", image: null, items: [], title: "Styling", url: "/blogs/styling" }],
      title: "Journal",
      url: "/collections",
    };
    const withDropdown = renderToStaticMarkup(
      createElement(DesktopMenu, { items: [dropdown], megaPanels: {} }),
    );
    expect(withDropdown).not.toContain('aria-current="page"');
    const withMega = renderToStaticMarkup(
      createElement(DesktopMenu, { items: [dropdown], megaPanels: { journal: "panel" } }),
    );
    expect(withMega).toMatch(/<a [^>]*aria-current="page"[^>]*>Journal</);
    const trigger = source("components/nav/desktop-menu.tsx");
    expect(trigger).toContain("aria-[current=page]:font-medium aria-[current=page]:underline");
  });
});

describe("announcement bar", () => {
  const bar = source("components/announcement-bar/rotator.tsx");

  it("sits on the scheme surface without a rule of its own; the header's rule divides them, as in Liquid", () => {
    const aside = lineWith(bar, "[--ring:currentColor]");
    expect(aside).toContain("bg-surface");
    expect(aside).not.toContain("border-b");
  });

  it("centres each message in the bar, however tall the longest message is", () => {
    expect(lineWith(bar, "col-start-1 row-start-1")).toContain("self-center");
  });
});

describe("footer bottom row", () => {
  const footer = source("components/footer/index.tsx");

  it("draws its top rule only from 768px; on phones the last accordion's rule already separates it", () => {
    const row = lineWith(footer, "md:flex-row md:justify-between");
    expect(row).toMatch(/\bmd:border-t\b/);
    expect(row).not.toMatch(/(?<![\w:-])border-t\b/);
  });

  it("opens about 32px under the last accordion's rule on phones, as Liquid's footer bottom", () => {
    expect(footer).toContain('<Sections className="gap-8 md:gap-15">');
  });
});
