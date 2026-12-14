import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const bar = readFileSync(join(process.cwd(), "components/action-bar/index.tsx"), "utf8");
const classes =
  bar
    .match(/"fixed [^"]*"/)?.[0]
    .slice(1, -1)
    .split(" ") ?? [];

describe("agent action bar over the tab bar", () => {
  it("rises with a transform, which is no layout shift, never by animating bottom", () => {
    expect(classes).toContain("transition-[translate]");
    expect(classes.filter((token) => /(^|:)bottom-/.test(token))).toEqual(["bottom-5"]);
  });

  it("keeps its old 5.25rem resting place over the visible tab bar through 768px", () => {
    expect(classes).toContain(
      "max-[769px]:[body:has([data-slot=mobile-bottom-nav][data-hidden=false])_&]:-translate-y-[calc(4rem+env(safe-area-inset-bottom,0px))]",
    );
  });
});
