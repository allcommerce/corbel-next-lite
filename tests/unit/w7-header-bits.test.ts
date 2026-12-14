import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("header wordmark on phones", () => {
  // Liquid component-header.css: clamp(--type-base, 5.6vw, --icon-size-md), line-height 1.05, cap-height adjust 0.68 under 1024px.
  it("follows Liquid's clamp, line height and cap-height adjust", () => {
    const nav = read("components/nav/index.tsx");
    expect(nav).toContain("text-[clamp(1rem,5.6vw,1.375rem)] leading-[1.05]");
    expect(nav).toContain("max-lg:[font-size-adjust:cap-height_0.68]");
  });
});
