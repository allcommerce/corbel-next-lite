import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { shopConfig } from "@/lib/config";

// Liquid main-blog's enable_tag_filter: templates/blog.json ships it on, but the Liquid demo's live theme runs it off.
describe("journal tag filter setting", () => {
  it("is off, as on the Liquid demo", () => {
    expect(shopConfig.blog.tagFilter.isEnabled).toBe(false);
  });

  it("draws the pill row only while the setting is on", () => {
    expect(readFileSync("components/blog/blog-index.tsx", "utf8")).toContain(
      "shopConfig.blog.tagFilter.isEnabled && tags.length > 0",
    );
  });
});
