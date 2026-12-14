import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("footer details", () => {
  // component-footer.css .footer__social-link: the scheme text at opacity 0.6, which also fades the 15% border.
  it("rests the social icons at 0.6 opacity, full on hover and focus", () => {
    const social = read("components/footer/social-links.tsx");
    expect(social).toContain(
      "border border-foreground/15 text-foreground opacity-60 transition-[opacity,border-color] hover:border-foreground/40 hover:opacity-100 focus-visible:opacity-100",
    );
    expect(social).not.toContain("text-muted-foreground");
  });

  // component-footer.css: the grid's 20px margin under the rule, then the bar's 32px padding; the copyright at the
  // body line-height, with the 16px rte paragraph margin under it.
  it("spaces the bottom row as Liquid's bar", () => {
    const footer = read("components/footer/index.tsx");
    expect(footer).toMatch(
      /const BOTTOM_TEXT = "text-xs leading-\(--body-line-height\) text-muted-strong";/,
    );
    expect(footer).toContain("md:flex-row md:justify-between md:border-t md:pt-13 md:text-start");
    // Liquid's rich-text copyright keeps its 16px paragraph margin, also when Powered by Shopify wraps.
    expect(footer).toContain('className="flex flex-wrap justify-center gap-x-4 md:justify-start"');
    expect(footer).toContain('<p className={cn(BOTTOM_TEXT, "pb-4")}>{copyright}</p>');
  });
});
