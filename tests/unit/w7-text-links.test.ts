import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid component-snippets.css .btn--text: --btn-letter-spacing and --btn-text-transform, a 1px underline 3px
// under the text in --scheme-text-secondary that turns currentColor on hover and focus, and the sprite arrow.
describe("arrow text link", () => {
  const link = read("components/sections/text-link.tsx");

  it("uses the button lettering, not a wider tracking of its own", () => {
    expect(link).toContain("font-medium button-type");
    expect(link).not.toContain("tracking-[0.08em]");
  });

  it("underlines 1px, 3px under the text, muted until hover or focus", () => {
    expect(link).toContain(
      "underline decoration-muted-foreground decoration-1 underline-offset-3 transition-[text-decoration-color] group-hover:decoration-current group-focus-visible:decoration-current",
    );
  });

  it("draws Liquid's long arrow at the icon stroke", () => {
    expect(link).toContain('<path d="M3 12h18" vectorEffect="non-scaling-stroke" />');
    expect(link).toContain('<path d="m15 6 6 6-6 6" vectorEffect="non-scaling-stroke" />');
    expect(link).toContain("strokeWidth={1.25}");
  });
});
