import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("footer columns", () => {
  const footer = source("components/footer/index.tsx");
  const social = source("components/footer/social-links.tsx");

  // component-footer.css .footer--cols-brand-weighted: repeat(auto-fit, minmax(140px, 1fr)), so from 1024px to ~1110px
  // six tracks do not fit and the last column wraps under the brand (an 822px footer at 1100px, not 551px).
  it("lays Liquid's brand-weighted grid from 1024px: auto-fit 140px tracks, the brand spanning two", () => {
    expect(footer).toContain("lg:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]");
    expect(footer).toContain("lg:col-span-2");
    expect(footer).not.toContain("--footer-tracks");
    expect(footer).not.toContain("lg:grid-cols-subgrid");
    expect(footer).not.toContain("lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]");
  });

  it("keeps the social row 32px over the phone accordion", () => {
    expect(footer).toContain("grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10");
  });

  it("flows brand and columns through one 2-up grid from 768 to 1023px, 40px apart, like Liquid", () => {
    expect(footer).toContain(
      "md:grid-cols-2 md:gap-10 lg:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]",
    );
    expect(footer).toContain('"grid border-t border-border md:contents"');
    expect(footer).not.toContain("md:data-[columns=3]:grid-cols-3");
    expect(footer).not.toContain("md:data-[columns=4]:grid-cols-4");
  });

  it("sets column headings on a 1.2 line, 20px over the first row", () => {
    expect(footer).toContain('const DESKTOP_HEADING = cn(COLUMN_HEADING, "leading-[1.2]")');
    expect(footer).toContain('"hidden content-start gap-5 md:grid"');
  });

  it("centres the visit column's first line in a 44px row and spaces its paragraphs 8px apart, link inline", () => {
    expect(footer).toContain('"grid gap-2 py-[calc((2.75rem-1lh)/2)] text-sm');
    expect(footer).not.toContain("mt-2 first:mt-0");
    expect(footer).not.toContain('<p className="py-1"');
  });

  it("spaces the social buttons 12px apart", () => {
    expect(social).toContain('className="flex flex-wrap items-center gap-3"');
  });
});
