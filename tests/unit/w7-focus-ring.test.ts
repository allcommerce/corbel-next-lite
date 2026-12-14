import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

// Liquid base.css: *:focus-visible { outline: 2px solid var(--scheme-focus-ring); outline-offset: 3px }, and every
// light Corbel scheme's focus_ring is #2563EB.
describe("keyboard focus ring", () => {
  it("is Liquid's blue, 3px out from the control", () => {
    expect(read("app/globals.css")).toMatch(/--ring: #2563eb;/);
    expect(read("app/corbel-theme.css")).toMatch(
      /\*:focus-visible \{\s*outline: 2px solid var\(--ring\);\s*outline-offset: 3px;/,
    );
  });

  it("follows each preset scheme's ring, cyan on the dark ones", () => {
    const presets = read("app/presets.css");
    expect(presets).not.toContain("--ring: var(--foreground)");
    expect(presets).toMatch(/:root\[data-preset="bisque"\] \{[^}]*--ring: #2563eb;/);
    expect(presets).toMatch(/:root\[data-preset="savile"\] \{[^}]*--ring: #22d3ee;/);
    expect(presets).toMatch(
      /:root\[data-preset="corbel"\]\[data-theme="dark"\] \{[^}]*--ring: #22d3ee;/,
    );
  });

  // `outline-none` sets --tw-outline-style: none, which an `outline-2` utility then inherits, so the ring never drew.
  it("is not switched off on buttons, fields, selects and gallery arrows", () => {
    for (const path of [
      "components/collections/sort-select.tsx",
      "components/not-found/not-found-content.tsx",
      "components/product-detail/buy-buttons.tsx",
      "components/product-detail/lightbox.tsx",
      "components/ui/button.tsx",
      "components/ui/input.tsx",
      "components/ui/select.tsx",
      "components/ui/textarea.tsx",
    ]) {
      const source = read(path);
      expect(source, path).not.toMatch(/outline-(none|hidden) [^"]*focus-visible:(ring|outline)/);
      expect(source, path).not.toContain("focus-visible:ring-ring/50");
    }
  });
});
