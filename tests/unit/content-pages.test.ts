import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseCopy } from "@/lib/content";

const read = (path: string) => readFileSync(path, "utf8");

describe("image with text", () => {
  const source = read("components/sections/image-with-text.tsx");

  it("takes its section's colour scheme instead of a fixed muted background", () => {
    expect(source).not.toMatch(/className="bg-muted" frame/);
  });

  it("sets each line of copy as its own spaced paragraph", () => {
    expect(source).toContain("<SectionCopy");
    expect(parseCopy("First line\n\nSecond line\n").map((line) => line.length)).toEqual([1, 1]);
  });
});
