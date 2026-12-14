import { describe, expect, it } from "vitest";

import { activeMessageIndex, announcementControlSlots } from "@/lib/sections";

describe("activeMessageIndex", () => {
  it("keeps an index inside the list", () => {
    expect(activeMessageIndex(1, 3)).toBe(1);
  });

  it("wraps an index left over from a longer list, so one message stays visible", () => {
    expect(activeMessageIndex(2, 1)).toBe(0);
    expect(activeMessageIndex(4, 3)).toBe(1);
  });

  it("returns 0 for an empty list", () => {
    expect(activeMessageIndex(2, 0)).toBe(0);
  });
});

describe("announcementControlSlots", () => {
  it("puts pause and previous at the start, next and close at the end", () => {
    expect(announcementControlSlots(3)).toEqual({
      end: ["next", "close"],
      start: ["pause", "previous"],
    });
  });

  it("reserves the start slot of a lone message so it stays centred against close", () => {
    expect(announcementControlSlots(1)).toEqual({ end: ["close"], start: ["spacer"] });
  });
});
