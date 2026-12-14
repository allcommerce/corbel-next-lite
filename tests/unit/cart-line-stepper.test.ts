import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("cart line stepper", () => {
  const lineItem = source("components/cart/line-item.tsx");

  it("keeps minus enabled at 1 where the line can be removed: Liquid's stepper runs to 0 and empties the line", () => {
    expect(lineItem).not.toContain("quantity <= 1}");
    expect(lineItem).toContain("quantity <= (canRemove ? 0 : 1)");
  });
});
