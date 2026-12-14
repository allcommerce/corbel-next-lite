import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { HERO_UNDER_HEADER_CLASS } from "@/components/sections/hero-slideshow";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const openingTag = (file: string, marker: string) => {
  const at = file.indexOf(marker);
  const start = file.lastIndexOf("<", at);
  return file.slice(start, file.indexOf(">", at) + 1);
};
const classesOf = (tag: string) => /className="([^"]*)"/.exec(tag)?.[1].split(/\s+/) ?? [];

describe("header geometry", () => {
  const nav = source("components/nav/index.tsx");

  it("draws the hairline on the sticky wrapper, so the <header> band is Liquid's 64px .header inside a 65px .header-wrapper", () => {
    const wrapper = openingTag(nav, 'id="nav-outer"');
    expect(wrapper.startsWith("<div")).toBe(true);
    expect(classesOf(wrapper)).toEqual(
      expect.arrayContaining(["border-b", "border-border", "sticky"]),
    );

    const header = openingTag(nav, "<header");
    expect(nav.indexOf("<header")).toBeGreaterThan(nav.indexOf('id="nav-outer"'));
    expect(classesOf(header).filter((name) => /^border|^pt-/.test(name))).toEqual([]);
  });
});

describe("overlay hero", () => {
  it("pulls up under the whole header wrapper, hairline included, as Liquid's --header-height-actual", () => {
    const hero = source("components/sections/hero-slideshow.tsx");
    expect(openingTag(hero, "data-header-overlay")).toContain(
      "className={HERO_UNDER_HEADER_CLASS}",
    );
    expect(HERO_UNDER_HEADER_CLASS.split(/\s+/)).toContain(
      "-mt-[calc(4rem+1px+env(safe-area-inset-top,0px))]",
    );
  });
});

describe("footer geometry", () => {
  it("draws no top border, as Liquid's footer section meets the page on its tint alone", () => {
    const footer = openingTag(source("components/footer/index.tsx"), "<footer");
    expect(classesOf(footer).filter((name) => name.startsWith("border"))).toEqual([]);
  });
});
