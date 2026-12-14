import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const page = readFileSync(join(process.cwd(), "components/cart/cart-page.tsx"), "utf8");

// Liquid's head row has three labels in the row's four tracks, so Total fills the auto track: QUANTITY at x 680, TOTAL at 799 at 1440.
describe("cart table head", () => {
  it("lets Total take the third, auto track as Liquid's", () => {
    expect(page).toContain('<span className="text-end">Total</span>');
    expect(page).not.toContain("col-start-4");
  });

  it("starts the first row on the head's rule, as Liquid's rows follow it with no gap", () => {
    expect(page).not.toContain('<div className="grid gap-2">');
  });
});
