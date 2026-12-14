import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { MEDIA_RADIUS } from "@/components/sections/section-styles";

const theme = readFileSync("app/corbel-theme.css", "utf8");
const read = (path: string) => readFileSync(path, "utf8");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("primary button", () => {
  it("fills with the scheme's text colour on its background, like Liquid's .btn--primary", () => {
    expect(theme).toMatch(
      /:root,\s*\[data-scheme\] \{[^}]*--button: var\(--foreground\);[^}]*--button-foreground: var\(--background\);/,
    );
  });

  it("fills with the scheme accent and dark ink in dark mode", () => {
    expect(theme).toMatch(
      /:root\[data-theme="dark"\],\s*\[data-theme="dark"\] \[data-scheme\] \{[^}]*--button: var\(--brand\);[^}]*--button-foreground: #1a1a1a;/,
    );
  });

  // Liquid #1060: one hover for every primary button, its fill 12% toward its label in oklab; no lift or shadow.
  it("steps its fill toward its label on hover", () => {
    const button = read("components/ui/button.tsx");
    const variant = button.match(/default:\s*"([^"]*)"/)?.[1] ?? "";
    expect(variant).toContain("bg-button text-button-foreground");
    expect(variant).toContain("hover:not-disabled:bg-button-hover");
    expect(variant).not.toContain("hover:-translate-y-px");
    expect(theme).toContain(
      "--button-hover: color-mix(in oklab, var(--button) 88%, var(--button-foreground));",
    );
    expect(variant).not.toContain("bg-primary");
    expect(button).toContain("duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]");
  });

  it("draws the storefront's primary calls to action with the button tokens", () => {
    for (const path of [
      "app/[locale]/account/sign-in-failed/page.tsx",
      "app/global-error.tsx",
      "components/product-detail/product-detail-section.tsx",
    ]) {
      expect(read(path), path).not.toMatch(/\bbg-primary\b/);
    }
  });
});

describe("form fields", () => {
  it("are transparent with Liquid's 4px corner and 12px 16px padding, without a shadow", () => {
    for (const path of ["components/ui/input.tsx", "components/ui/textarea.tsx"]) {
      const source = read(path);
      expect(source, path).toContain("rounded-lg");
      expect(source, path).toContain("bg-transparent");
      expect(source, path).toContain("px-4");
      expect(source, path).not.toContain("shadow-xs");
    }
  });

  it("outline the Corbel schemes with Liquid's 3:1 field border", () => {
    expect(read("app/globals.css")).toMatch(/--input: #8d8c89;/);
    expect(theme).toMatch(/\[data-scheme="scheme-1"\] \{[^}]*--input: #8d8c89;/);
  });
});

describe("page container", () => {
  it("caps at Liquid's 1440px page width", () => {
    expect(theme).toMatch(/--container-page: 90rem;/);
    expect(read("components/ui/container.tsx")).toContain("max-w-page px-gutter");
  });

  it("pads with Liquid's gutter: 24px growing to 48px from 750px, two thirds below", () => {
    expect(theme).toMatch(/--spacing-gutter: var\(--gutter\);/);
    expect(theme).toContain("--gutter: max(min(24px, 7vw), min(3.333vw, 3rem));");
    expect(theme).toMatch(
      /@media \(max-width: 749px\) \{\s*:root \{\s*--gutter: min\(16px, 5\.4vw\);/,
    );
  });

  it("breaks out to the screen edge by the gutter, never a fixed 20px or 40px", () => {
    const offenders = sources("components")
      .filter((path) => !/[\\/](cart|product-card)[\\/]/.test(path))
      .filter((path) => /-mx-5\b|lg:-mx-10|px-5 lg:px-10|max-w-384/.test(read(path)));
    expect(offenders).toEqual([]);
  });
});

describe("heading line height", () => {
  it("defaults headings to 1.2 but yields to a leading utility", () => {
    expect(theme).toContain("line-height: var(--tw-leading, 1.2);");
  });

  it("needs no important modifier on leading utilities", () => {
    const offenders = sources("components")
      .concat(sources("app"))
      .filter((path) => /leading-\[[^\]]*\]!/.test(read(path)));
    expect(offenders).toEqual([]);
  });
});

describe("media radius", () => {
  it("rounds media with Liquid's --radius-md through a token", () => {
    expect(theme).toMatch(/--radius-media: 4px;/);
    expect(MEDIA_RADIUS).toBe("rounded-media");
  });
});

describe("404 page", () => {
  it("lets the footer follow the short not-found content, as Liquid's main has no minimum height", () => {
    expect(read("app/[locale]/layout.tsx")).not.toMatch(/className="[^"]*(?<![\w:\]-])min-h-dvh/);
    expect(read("components/not-found/not-found-content.tsx")).toContain('data-slot="not-found"');
  });
});

describe("scrollbar gutter", () => {
  it("reserves the scrollbar from first paint, as Liquid's base.css does", () => {
    expect(read("app/[locale]/layout.tsx")).toMatch(
      /<html\b[^>]*\sclassName="\[scrollbar-gutter:stable\]"/,
    );
    // AGENTS.md: no global element rules in globals.css.
    expect(read("app/globals.css")).not.toMatch(/scrollbar-gutter/);
  });
});
