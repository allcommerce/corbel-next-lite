import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid component-snippets.css: .btn--primary:hover takes --scheme-btn-bg-hover, the fill 12% toward the label.
describe("primary buttons", () => {
  it("share the stepped fill on hover instead of a lift or fading", () => {
    for (const path of [
      "app/[locale]/account/sign-in-failed/page.tsx",
      "app/global-error.tsx",
      "components/sections/hero-slideshow.tsx",
      "components/sections/rich-text.tsx",
    ]) {
      const source = read(path);
      expect(source, path).toContain("hover:bg-button-hover");
      expect(source, path).not.toContain("hover:shadow-[0_4px_12px_rgb(0_0_0/0.15)]");
    }
  });
});

// Liquid .btn--secondary: a 1.5px border in the text colour at the button radius; hover tints 5% and lifts 1px.
describe("secondary buttons", () => {
  const HOVER =
    "transition-[background-color,translate] hover:bg-foreground/5 motion-safe:hover:-translate-y-px";

  it("draw the hero's second button the same way, over a scrim or not", () => {
    const hero = read("components/sections/hero-slideshow.tsx");
    expect(hero).toContain(
      '"border-[1.5px] border-current hover:bg-current/5 motion-safe:hover:-translate-y-px"',
    );
    expect(hero).toContain(
      '"border-[1.5px] border-(--hero-ink) hover:bg-(--hero-ink)/5 motion-safe:hover:-translate-y-px"',
    );
  });
});
