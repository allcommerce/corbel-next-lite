import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Liquid's popular-search chip is 40.4px tall: the body's 1.6 leading inside 8px padding and a 1px border.
describe("popular search pills", () => {
  it("pin their line height", () => {
    const pills = readFileSync(
      join(process.cwd(), "components/search/search-no-results.tsx"),
      "utf8",
    );
    const line = pills.split("\n").find((text) => text.includes("rounded-full border")) ?? "";
    expect(line).toContain("leading-[1.6]");
  });
});
