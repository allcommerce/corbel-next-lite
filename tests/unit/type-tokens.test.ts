import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Label } from "@/components/ui/label";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("type tokens", () => {
  const globals = source("app/globals.css");

  it("set 12px and 14px text at Liquid's 1.6 body leading", () => {
    const theme = globals.slice(globals.indexOf("@theme inline {"));
    expect(theme).toMatch(/--text-xs--line-height: 1\.6;/);
    expect(theme).toMatch(/--text-sm--line-height: 1\.6;/);
  });

  it("set form labels at 1.6 too", () => {
    const html = renderToStaticMarkup(createElement(Label, null, "Email"));
    expect(html).not.toContain("leading-none");
    expect(html).toContain("leading-[1.6]");
  });
});

describe("strong muted text", () => {
  const theme = source("app/corbel-theme.css");
  const block = (selector: string) => {
    const start = theme.indexOf(`${selector} {`);
    return start === -1 ? "" : theme.slice(start, theme.indexOf("}", start));
  };

  it("is a colour utility over --muted-strong", () => {
    expect(theme).toMatch(/@theme inline \{[^}]*--color-muted-strong: var\(--muted-strong\);/);
  });

  it("takes Liquid's --scheme-text-muted per scheme in light mode", () => {
    expect(block(":root")).toContain("--muted-strong: #595959;");
    for (const [scheme, value] of [
      ["scheme-1", "#595959"],
      ["scheme-2", "#5f5a54"],
      ["scheme-3", "#62584c"],
      ["scheme-4", "#5c5c5c"],
      ["scheme-5", "#6b635e"],
      ["scheme-6", "#566553"],
    ]) {
      expect(block(`[data-scheme="${scheme}"]`), scheme).toContain(`--muted-strong: ${value};`);
    }
  });

  it("takes Liquid's dark-mode values", () => {
    expect(block(':root[data-theme="dark"]')).toContain("--muted-strong: #b3ada6;");
    for (const [scheme, value] of [
      ["scheme-1", "#b3ada6"],
      ["scheme-2", "#b7b1a7"],
      ["scheme-3", "#bbae9e"],
      ["scheme-4", "#ababab"],
      ["scheme-5", "#bcaba6"],
      ["scheme-6", "#b4c6b4"],
    ]) {
      expect(block(`[data-theme="dark"] [data-scheme="${scheme}"]`), scheme).toContain(
        `--muted-strong: ${value};`,
      );
    }
  });

  it("leaves the existing muted text colour alone", () => {
    expect(block('[data-scheme="scheme-1"]')).toContain("--muted-foreground: #6b6b6b;");
  });
});
