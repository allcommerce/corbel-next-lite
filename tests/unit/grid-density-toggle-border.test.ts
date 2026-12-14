import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const toggle = readFileSync(
  join(process.cwd(), "components/collections/grid-density-toggle.tsx"),
  "utf8",
);

// Liquid's .grid-toggle__btn is a field: --scheme-field-border at the field radius on every button, not only the active one.
describe("grid density toggle", () => {
  it("draws each button with the field border and radius", () => {
    expect(toggle).toContain("rounded-lg border border-input");
    expect(toggle).not.toContain("rounded-md border border-border");
  });
});
