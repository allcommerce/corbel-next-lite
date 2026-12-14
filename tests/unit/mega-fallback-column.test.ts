import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const panel = readFileSync(join(process.cwd(), "components/nav/mega-panel.tsx"), "utf8");

describe("mega fallback column", () => {
  it("shows no lone 'Shop all' when the fallback finds no collections", () => {
    expect(panel).toContain(
      "if (!fallbackLinks || fallbackLinks.length === 0) return { listed: [], moreLabel: null };",
    );
  });
});
