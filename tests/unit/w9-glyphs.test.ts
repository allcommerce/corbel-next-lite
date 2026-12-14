import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("Liquid's glyphs", () => {
  it("draws the hero pause and play with Liquid's slim solid glyphs, shared with the announcement bar", () => {
    const glyphs = read("components/ui/media-glyphs.tsx");
    expect(glyphs).toMatch(/<rect height="14" rx="1.25" width="2.5"/);
    expect(glyphs).toContain("M8.5 6.7Q8.5 5.5 9.51 6.15L17.49 11.35");
    for (const file of [
      "components/sections/hero-carousel.tsx",
      "components/announcement-bar/rotator.tsx",
    ]) {
      const source = read(file);
      expect(source).not.toMatch(/<(Pause|Play)\b/);
      expect(source).toContain('from "@/components/ui/media-glyphs"');
    }
    expect(read("components/sections/hero-carousel.tsx")).toMatch(
      /<PauseGlyph className="relative size-3\.5" \/>/,
    );
  });

  it("marks the cart line remove with Liquid's plain bin", () => {
    const line = read("components/cart/line-item.tsx");
    expect(line).not.toContain("Trash2Icon");
    expect(line).toMatch(/<TrashIcon className="size-4" \/>/);
  });
});
