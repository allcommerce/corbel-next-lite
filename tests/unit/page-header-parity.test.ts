import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const lineWith = (file: string, needle: string) =>
  file.split("\n").find((line) => line.includes(needle)) ?? "";

describe("page header", () => {
  const header = source("components/content/page-header.tsx");
  const h1 = lineWith(header, "<h1");

  it("starts the title's box on its cap line, as Liquid's page header, with a pull-up where text-box is missing", () => {
    expect(h1).toContain("[text-box:trim-start_cap_alphabetic]");
    expect(h1).toContain(
      "not-supports-[text-box:trim-start_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]",
    );
  });

  it("keeps Liquid's 24px ink gap under the breadcrumb and its 20/24/32px gap under the header", () => {
    const root = lineWith(header, "<header");
    expect(root).toContain("gap-6");
    expect(root).not.toMatch(/\b(md|lg):gap-/);
    expect(root).toContain("pb-5 min-[750px]:pb-6 min-[990px]:pb-8");
  });

  it("reads the intro at Liquid's 72ch measure", () => {
    expect(lineWith(header, "{intro}")).toContain("max-w-[72ch]");
  });
});

describe("breadcrumbs", () => {
  const html = renderToStaticMarkup(
    createElement(Breadcrumbs, {
      items: [
        { href: "/", label: "Home" },
        { href: "/collections", label: "Collections" },
      ],
    }),
  );

  it("open 24px under the header at every width, as Liquid's --page-header-gap-start", () => {
    expect(html).toMatch(/<nav aria-label="Breadcrumb" class="pt-6 text-xs[ "]/);
  });

  it("hug the cap height: the current crumb is a flex item so its trimmed label sets the row height", () => {
    expect(html).toMatch(/<li aria-current="page" class="[^"]*\binline-flex\b[^"]*">/);
  });

  it("hold the chevron in a 1cap box so the taller icon adds no height", () => {
    expect(html).toMatch(/<span aria-hidden="true" class="[^"]*h-\[1cap\][^"]*"><svg/);
  });

  it("use DM Sans's 0.7em cap height where the cap unit is missing, so the fallbacks never drop to the 1.6 line", () => {
    const crumbs = source("components/ui/breadcrumbs.tsx");
    expect(crumbs).toContain("not-supports-[height:1cap]:leading-[0.7em]");
    expect(crumbs).toContain("h-[1cap] shrink-0 items-center not-supports-[height:1cap]:h-[0.7em]");
  });

  it("fall back to a 1cap line box where text-box is missing", () => {
    expect(source("components/ui/breadcrumbs.tsx")).toContain(
      "not-supports-[text-box:trim-both_cap_alphabetic]:leading-[1cap]",
    );
  });
});
