import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

describe("Liquid's focus offset and announcement glyphs", () => {
  // component-product-gallery.css sets 2px on the gallery's thumbs and arrows, and .gc-denom / .gc-delivery-opt 2px on the gift card form.
  it("keeps no 2px focus offset outside the gallery and the gift card form; Liquid's ring sits 3px out", () => {
    const hits = execSync(
      'git grep -l "focus-visible:outline-offset-2" -- components app ":!components/product-detail/product-media.tsx" ":!components/product-detail/product-media-classes.ts" ":!components/product-detail/gift-card-form.tsx" || true',
      {
        encoding: "utf8",
      },
    ).trim();
    expect(hits).toBe("");
  });

  it("draws Liquid's slim solid pause and play glyphs", () => {
    const rotator = readFileSync(
      join(process.cwd(), "components/announcement-bar/rotator.tsx"),
      "utf8",
    );
    expect(rotator).not.toMatch(/<Pause\b/);
    expect(rotator).toContain('<PauseGlyph className="size-4" />');
    expect(rotator).toContain('<PlayGlyph className="size-4" />');
  });
});
