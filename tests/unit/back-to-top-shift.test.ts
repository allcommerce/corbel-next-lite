import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const button = readFileSync(join(process.cwd(), "components/back-to-top/index.tsx"), "utf8");
const classes =
  button
    .match(/"fixed [^"]*"/)?.[0]
    .slice(1, -1)
    .split(" ") ?? [];

describe("back to top over the tab bar", () => {
  it("rises with a transform, which is no layout shift, never by animating bottom", () => {
    expect(classes).toContain("transition-[opacity,translate]");
    expect(classes.filter((token) => /(^|:)bottom-/.test(token))).toEqual([
      "bottom-[calc(env(safe-area-inset-bottom,0px)+2rem)]",
    ]);
  });

  it("lifts 3rem over the visible tab bar through 768px", () => {
    expect(button).toContain(
      "max-[769px]:[body:has([data-slot=mobile-bottom-nav][data-hidden=false])_&]:[--back-to-top-lift:3rem]",
    );
  });

  it("drops 1rem while hidden, on the same transform as the lift", () => {
    expect(classes).toContain("data-[visible=false]:[--back-to-top-drop:1rem]");
    expect(classes).toContain(
      "translate-y-[calc(var(--back-to-top-drop,0rem)-var(--back-to-top-lift,0rem))]",
    );
  });
});
