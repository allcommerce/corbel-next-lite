import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const headerOf = (file: string) => {
  const start = file.indexOf("function CollectionHeader(");
  return file.slice(start, file.indexOf("\n}\n", start));
};
const lineWith = (block: string, needle: string) =>
  block.split("\n").find((line) => line.includes(needle)) ?? "";

// Liquid's collection header is the shared page header: at 1440 the breadcrumb at 125, the h1's cap line at 157.
describe("collection header", () => {
  const header = headerOf(source("components/collections/collection-page.tsx"));

  it("starts the title's box on its cap line, with a pull-up where text-box is missing", () => {
    const h1 = lineWith(header, "<h1");
    expect(h1).toContain("[text-box:trim-start_cap_alphabetic]");
    expect(h1).toContain(
      "not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]",
    );
  });

  it("keeps Liquid's 24px gap under the breadcrumb at every width, on Liquid's breakpoints", () => {
    const root = lineWith(header, "<header");
    expect(root).toContain("gap-6");
    expect(root).not.toMatch(/\b(md|lg):/);
  });

  it("reads the description at Liquid's 72ch measure", () => {
    expect(lineWith(header, "{description}")).toContain("max-w-[72ch]");
  });
});

// Liquid's component-collection.css .collection-hero: 280px to 749px, 400px from 750px.
describe("collection hero", () => {
  const file = source("components/collections/collection-page.tsx");
  const hero = file.slice(
    file.indexOf("function CollectionHero("),
    file.indexOf("function CollectionHeader("),
  );

  it("sets the title at Liquid's page-title size and 1.15 leading, 16px over the description", () => {
    expect(lineWith(hero, "<h1")).toContain("text-[clamp(2rem,4vw,3.25rem)] leading-[1.15]");
    expect(lineWith(hero, '<Container className="relative grid')).toContain("gap-4");
    expect(lineWith(hero, "max-w-[500px]")).toContain("leading-[1.6]");
    expect(lineWith(hero, "max-w-[500px]")).not.toContain("text-white/90");
  });

  it("switches height and padding at Liquid's 750px, not Tailwind's md", () => {
    expect(hero).toContain("min-h-70 items-end overflow-hidden bg-[#2a2a2a] min-[750px]:min-h-100");
    expect(lineWith(hero, '<Container className="relative grid')).toContain(
      "py-8 text-white min-[750px]:py-10",
    );
    expect(hero).not.toMatch(/\bmd:/);
  });
});
