import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const css = readFileSync("app/corbel-theme.css", "utf8");
const start = css.indexOf("body:has([data-header-overlay]");
const overlayRule = css.slice(start, css.indexOf("{", start));

describe("overlay header rule", () => {
  it("exists", () => {
    expect(overlayRule).toContain("#nav-outer");
  });

  // Next keeps a left route mounted under <Activity mode="hidden">, i.e. inside `display: none !important`.
  it("ignores a hero inside a hidden Activity subtree", () => {
    expect(overlayRule).toContain(':not([style*="display: none"] *)');
    expect(overlayRule).toContain(':not([style*="display:none"] *)');
  });
});
