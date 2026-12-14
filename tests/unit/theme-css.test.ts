import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const css = readFileSync("app/corbel-theme.css", "utf8");

describe("corbel-theme.css", () => {
  it("reads theme-only variables only inside @theme inline, which emits no custom properties", () => {
    const themeBlock = css.match(/@theme inline \{[^}]*\}/)?.[0] ?? "";
    const themeOnly = [...themeBlock.matchAll(/(--[\w-]+):/g)].map(([, name]) => name);
    const outside = css.replace(themeBlock, "");
    for (const name of themeOnly) expect(outside).not.toContain(`var(${name})`);
  });
});

describe("positive token contrast", () => {
  it("keeps discount badge text at 4.5:1 on its 15% tint over the page background", () => {
    const globals = readFileSync("app/globals.css", "utf8");
    const positive = globals.match(/--positive:\s*(#[0-9a-f]{6})/i)?.[1] ?? "";
    const rgb = (hex: string) =>
      [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
    const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const luminance = ([r, g, b]: number[]) =>
      0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    const fg = rgb(positive);
    const page = rgb("#fafaf8");
    const tint = fg.map((value, index) => value * 0.15 + page[index] * 0.85);
    const [hi, lo] = [luminance(tint), luminance(fg)].sort((a, b) => b - a);
    expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("section padding", () => {
  it("scales the padding setting to 50% on phones and 75% on tablets, full from 990px, as the Liquid sections do", () => {
    const rule = css.match(/@utility section-padding \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(rule).toContain("calc(var(--section-pt) * 0.5) calc(var(--section-pb) * 0.5)");
    expect(rule).toMatch(
      /min-width: 750px\)\s*\{\s*padding-block: calc\(var\(--section-pt\) \* 0\.75\)/,
    );
    expect(rule).toMatch(
      /min-width: 990px\)\s*\{\s*padding-block: var\(--section-pt\) var\(--section-pb\)/,
    );
  });
});

describe("article quotes", () => {
  it("drops the typography plugin's generated quote marks, which doubled the text's own", () => {
    expect(css).toMatch(
      /\.prose blockquote p::before,\s*\.prose blockquote p::after \{\s*content: none;/,
    );
  });
});
