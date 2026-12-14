import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const page = readFileSync(join(process.cwd(), "components/blog/article-page.tsx"), "utf8");

// Liquid's related-articles section ends the article with 96px, scaled to 72px on tablets and 48px on phones.
describe("article page end", () => {
  it("ends the page and its skeleton at the related section's scaled 96px", () => {
    expect(page).not.toContain("pb-16");
    expect(page.match(/pb-12 [^"]*min-\[750px\]:pb-18 [^"]*min-\[990px\]:pb-24/g)).toHaveLength(2);
  });
});
