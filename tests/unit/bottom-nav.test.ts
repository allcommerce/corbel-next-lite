import { describe, expect, it } from "vitest";

import { BOTTOM_NAV_HIDE_AFTER, currentBottomNavTab, nextBottomNavState } from "@/lib/bottom-nav";

describe("nextBottomNavState", () => {
  const run = (from: number, to: number, step: number, hidden: boolean) => {
    let state = { anchorY: from, hidden };
    for (let y = from + step; step > 0 ? y <= to : y >= to; y += step) {
      state = nextBottomNavState(state, y);
    }
    return state.hidden;
  };

  it("always shows near the top of the page", () => {
    expect(nextBottomNavState({ anchorY: 500, hidden: true }, BOTTOM_NAV_HIDE_AFTER).hidden).toBe(
      false,
    );
  });

  it("hides on a scroll down and shows on a scroll up past the threshold", () => {
    expect(run(300, 340, 40, false)).toBe(true);
    expect(run(340, 300, -40, true)).toBe(false);
  });

  it("adds up slow scrolls of a pixel or two", () => {
    expect(run(600, 300, -2, true)).toBe(false);
    expect(run(300, 600, 1, false)).toBe(true);
  });

  it("keeps its state through jitter of a few pixels", () => {
    expect(nextBottomNavState({ anchorY: 300, hidden: false }, 302).hidden).toBe(false);
    expect(nextBottomNavState({ anchorY: 302, hidden: true }, 300).hidden).toBe(true);
  });
});

describe("currentBottomNavTab", () => {
  it("maps the home, search and account paths to their tabs", () => {
    expect(currentBottomNavTab("/")).toBe("home");
    expect(currentBottomNavTab("/search")).toBe("search");
    expect(currentBottomNavTab("/account/orders")).toBe("account");
  });

  it("marks nothing elsewhere, including look-alike paths", () => {
    expect(currentBottomNavTab("/collections/all")).toBeNull();
    expect(currentBottomNavTab("/pages/accounting")).toBeNull();
    expect(currentBottomNavTab("/searchlight")).toBeNull();
    expect(currentBottomNavTab(null)).toBeNull();
  });
});
