import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const rotator = readFileSync(
  join(process.cwd(), "components/announcement-bar/rotator.tsx"),
  "utf8",
);

describe("announcement bar dismiss focus", () => {
  it("does not call checkVisibility unguarded (Safari < 17.4 lacks it)", () => {
    expect(rotator).not.toMatch(/\.checkVisibility\(\)/);
    expect(rotator).toContain("checkVisibility?.()");
  });
});

describe("announcement bar dismiss timer", () => {
  it("stops rotating once the bar is dismissed", () => {
    expect(rotator).toMatch(/if \(isDismissed \|\| !canRotate/);
  });
});
