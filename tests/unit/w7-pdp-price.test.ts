import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("prices", () => {
  // Liquid's .price sets no letter-spacing: prices read at normal tracking everywhere.
  it("sets prices at normal tracking", () => {
    expect(read("components/product/price.tsx")).not.toContain("tracking-tight");
  });
});
