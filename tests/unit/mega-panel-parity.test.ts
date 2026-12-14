import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

// component-mega-menu.css (the Liquid demo at 1440: 301px link columns, a 330px aside, 30px link rows).
describe("mega panel, as Liquid's", () => {
  const panel = read("components/nav/mega-panel.tsx");

  it("lays the columns, the 10% wider aside and the footer on one grid", () => {
    expect(panel).toContain('"grid items-start gap-x-8 gap-y-4 max-xl:gap-x-5"');
    expect(panel).toContain('"grid-cols-[1fr_1fr_1fr_1.1fr] max-xl:grid-cols-4"');
    expect(panel).toContain('className="min-w-0 border-s border-border ps-6"');
    expect(panel).toContain(
      "col-span-full flex flex-wrap items-center justify-between gap-4 border-t border-border pt-3",
    );
    expect(panel).toContain("py-6 max-xl:py-5");
    expect(read("components/nav/desktop-menu.tsx")).toContain('? "inset-x-0 border-t shadow-md"');
  });

  it("sets column headings in the body font and links in the text colour, 4px above and below", () => {
    expect(panel).toContain(
      "mb-3 inline-block border-b border-border pb-2 text-xs font-medium tracking-[0.08em] uppercase",
    );
    expect(panel).toContain(
      "flex items-center gap-3 py-1 text-sm leading-[1.4] text-foreground underline decoration-transparent",
    );
    expect(panel).toContain('<ul className="flex flex-col gap-0.5">');
  });

  it("always links the trigger's own page in the footer", () => {
    expect(panel).toContain("const landingUrl = isPlaceholderUrl(item.url) ? null : item.url;");
    expect(panel).not.toContain("menuLandingUrl");
  });

  it("draws the promo full width with its 12px heading gap, and 40px featured thumbnails", () => {
    expect(panel).toContain(
      'className="relative block w-full overflow-hidden rounded-sm bg-muted"',
    );
    expect(panel).toContain('!drawer && "mt-3"');
    expect(panel).toContain(
      'className="relative size-10 shrink-0 overflow-hidden rounded-sm bg-muted"',
    );
    expect(panel).toContain('"text-xs font-medium tracking-[0.06em] uppercase"');
  });
});

describe("mega panel images", () => {
  it("keeps the shared 100vw sizes contract, so the promo and thumbnails reuse the grid's assets", () => {
    const panel = read("components/nav/mega-panel.tsx");
    expect(panel.match(/sizes="[^"]*"/g)?.every((value) => value === 'sizes="100vw"')).toBe(true);
  });
});
