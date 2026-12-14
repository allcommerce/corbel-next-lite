import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";

const html = renderToStaticMarkup(
  createElement(Breadcrumbs, {
    items: [
      { href: "/", label: "Home" },
      { href: "/products/woven-wall-hanging", label: "Woven Wall Hanging" },
    ],
  }),
);

describe("Breadcrumbs", () => {
  it("reads in sentence case without the wide tracking of an eyebrow", () => {
    expect(html).not.toMatch(/\buppercase\b/);
    expect(html).not.toMatch(/tracking-/);
  });

  it("separates crumbs with a chevron, not a slash", () => {
    expect(html).not.toMatch(/>\/</);
    expect(html).toMatch(/<svg[^>]*lucide-chevron-right/);
  });

  it("shows the current page in the foreground colour", () => {
    expect(html).toMatch(/<li aria-current="page" class="[^"]*\btext-foreground\b[^"]*">/);
    expect(html).toContain("Woven Wall Hanging");
  });

  // Liquid's trail: one line that scrolls, a long current title ends in an ellipsis (the Liquid demo 390, Naturally Tanned Leather).
  it("keeps the trail on one line and truncates the current page", () => {
    const list = /<ol class="([^"]*)"/.exec(html)?.[1].split(" ") ?? [];
    expect(list).toEqual(
      expect.arrayContaining(["overflow-x-auto", "overflow-y-hidden", "py-4", "-my-4"]),
    );
    expect(list).not.toContain("flex-wrap");
    // Without it, the trail's length widened the article column (343 → 376px at 390).
    expect(html).toMatch(/<nav [^>]*class="[^"]*\[contain:inline-size\]/);
    expect(html).toMatch(/<li class="[^"]*\bshrink-0\b[^"]*\bwhitespace-nowrap\b/);
    expect(html).toMatch(/<li aria-current="page" class="[^"]*\bmin-w-0\b/);
    expect(html).toMatch(/<span class="[^"]*\btruncate\b[^"]*">Woven Wall Hanging</);
  });
});
