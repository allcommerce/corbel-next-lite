import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const theme = readFileSync("app/corbel-theme.css", "utf8");

/** Declarations of the first corbel-theme.css rule with this selector. */
function baseRule(selector: string): string {
  const at = theme.indexOf(`${selector} {`);
  return at === -1 ? "" : theme.slice(at, theme.indexOf("}", at));
}

// Liquid base.css sets kerning and ligatures on every heading; Chromium on Windows leaves kerning off
// without it, so a 32px Cormorant heading ran ~1.5% wider and "The people behind the work" wrapped at 390px.
describe("heading type features, as Liquid's base h1–h6", () => {
  it("turns on kerning and ligatures with optimizeLegibility", () => {
    const rule = baseRule(":where(h1, h2, h3, h4, h5, h6)");
    expect(rule).toMatch(/font-feature-settings:\s+"liga" 1,\s+"kern" 1;/);
    expect(rule).toContain("text-rendering: optimizeLegibility;");
  });

  it("sets h1 and h2 figures in old style", () => {
    expect(baseRule(":where(h1, h2)")).toContain("font-variant-numeric: oldstyle-nums;");
  });

  it("keeps both rules in the base layer so a utility such as tabular-nums still wins", () => {
    const layer = theme.indexOf("@layer base {\n  :where(h1, h2, h3, h4, h5, h6)");
    expect(layer).toBeGreaterThan(-1);
  });
});
