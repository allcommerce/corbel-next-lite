import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { isScrollIntentKey } from "@/lib/collections";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

// Liquid's infinite mode: the loaded cards, then a sentinel and a spinner; no placeholder cards that stretch the page.
describe("infinite product grid", () => {
  const grid = read("components/collections/infinite-product-grid.tsx");
  const lib = read("lib/collections/index.ts");

  it("renders no placeholder cards after the loaded products", () => {
    expect(grid).not.toContain("ProductCardSkeleton");
    expect(grid).not.toContain("data-placeholder-index");
    expect(lib).not.toContain("nextPageSkeletonCount");
  });

  it("watches a sentinel under the grid and starts the next page well before it scrolls in", () => {
    expect(grid).toContain('data-slot="load-more-sentinel"');
    // End or a fast scrollbar drag can carry the sentinel past the top: reached, not missed.
    expect(grid).toMatch(/rootMargin: "\d{6,}px 0px \d{4}px"/);
    expect(grid).not.toContain('rootMargin: "200px"');
  });

  it("shows Liquid's spinner ring over a 1px row, so loading moves nothing and the page ends as Liquid's", () => {
    expect(grid).toContain('data-slot="load-more"');
    expect(grid).toContain('role="status"');
    expect(grid).toContain("animate-spin");
    expect(grid).toContain("motion-reduce:animate-none");
    // Liquid's .load-more__sentinel is 1px; the spinner, button and retry sit over it, out of flow.
    expect(grid).toContain('"relative flex h-px items-center justify-center"');
    expect(grid).not.toContain("flex h-11 items-center");
    expect(grid).toMatch(/<div className="absolute" role="status">/);
  });
});

const element = (tagName: string, isContentEditable = false) => ({ isContentEditable, tagName });

// Liquid's WCAG 2.1.1 gate: a Tab focus-scroll is not intent to load; scroll keys on the page are.
describe("isScrollIntentKey", () => {
  it("accepts the keys that scroll the page", () => {
    for (const key of ["PageDown", "End", "ArrowDown", " "]) {
      expect(isScrollIntentKey({ key, target: element("BODY") })).toBe(true);
    }
  });

  it("ignores other keys", () => {
    for (const key of ["Tab", "Enter", "ArrowUp", "a"]) {
      expect(isScrollIntentKey({ key, target: element("BODY") })).toBe(false);
    }
  });

  // The page still scrolls on these keys from a link, and on all but Space from a button or summary.
  it("ignores only the keys the focused element consumes", () => {
    const scrollKeys = [" ", "ArrowDown", "End", "PageDown"];
    const consumed: Record<string, string[]> = {
      A: [],
      BUTTON: [" "],
      INPUT: scrollKeys,
      SELECT: scrollKeys,
      SUMMARY: [" "],
      TEXTAREA: scrollKeys,
    };
    for (const [tag, keys] of Object.entries(consumed)) {
      for (const key of scrollKeys) {
        expect(isScrollIntentKey({ key, target: element(tag) }), `${tag} ${key}`).toBe(
          !keys.includes(key),
        );
      }
    }
    for (const key of scrollKeys) {
      expect(isScrollIntentKey({ key, target: element("DIV", true) })).toBe(false);
    }
    expect(isScrollIntentKey({ key: "End", target: null })).toBe(true);
  });
});

describe("infinite product grid, Liquid's load-more behaviour", () => {
  const grid = read("components/collections/infinite-product-grid.tsx");

  // Dragging the scrollbar or clicking its track fires no wheel, touch or key event.
  it("counts a scroll while a pointer button is down as a gesture, reset by any key", () => {
    expect(grid).toContain('addEventListener("pointerdown"');
    expect(grid).toContain('addEventListener("pointerup"');
    expect(grid).toContain('addEventListener("scroll"');
    expect(grid).toContain("pointerDownRef");
  });

  it("shows the load-more button when the load-more row sits fully in view for a second", () => {
    expect(grid).toContain("threshold: 1");
    expect(grid).toContain("STALLED_AFTER_MS = 1000");
    expect(grid).toContain("data-stalled={stalled}");
    expect(grid).toContain("data-[stalled=true]:opacity-100");
  });

  it("auto-loads only after a scroll gesture", () => {
    expect(grid).toContain('addEventListener("wheel"');
    expect(grid).toContain('addEventListener("touchmove"');
    expect(grid).toContain('addEventListener("keydown"');
    expect(grid).toContain("isScrollIntentKey(");
    expect(grid).toContain("userScrolledRef");
  });

  it("offers a keyboard button that shows on focus, without disabling it while it loads", () => {
    expect(grid).toContain("Load more products");
    expect(grid).toContain("focus-visible:opacity-100");
    expect(grid).toContain("aria-disabled");
    expect(grid).not.toMatch(/\sdisabled=/);
  });

  it("offers a retry box in the load-more row on error, in flow so it never runs into the footer", () => {
    expect(grid).toContain('role="alert"');
    expect(grid).toContain("Retry");
    // The 1px row grows around the alert; out of flow it would overlap the footer on a phone.
    expect(grid).toMatch(
      /failed\s*\?\s*"relative flex justify-center"\s*:\s*"relative flex h-px items-center justify-center"/,
    );
    expect(grid).toContain('className="flex flex-col items-center gap-3 text-center text-sm"');
  });
});

// A page fetched only once the end is in view lands under a footer the shopper already sees: a layout shift.
describe("infinite product grid prefetch", () => {
  const grid = read("components/collections/infinite-product-grid.tsx");

  it("fetches the next page while idle and reuses that request when the end is reached", () => {
    expect(grid).toContain("requestIdleCallback(prefetch");
    expect(grid).toContain("requestPage(pageInfo.endCursor, failed)");
    expect(grid.match(/loadMoreBrowseProductsAction\(/g)).toHaveLength(1);
  });

  it("shows the spinner only while the page is still on its way", () => {
    expect(grid).toContain("if (!request.settled) setIsLoading(true);");
  });
});
