import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { FILTER_TOGGLE_CLASS_NAME } from "@/components/collections/filter-toggle";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("Filters toggle", () => {
  it("is a bordered button with the Liquid .filter-toggle states", () => {
    for (const token of [
      "border",
      "border-border",
      "rounded-lg",
      "min-h-11",
      "px-4",
      "py-2",
      "text-xs",
      "hover:border-foreground",
      "hover:bg-surface",
      "focus-visible:outline-2",
    ]) {
      expect(FILTER_TOGGLE_CLASS_NAME.split(" ")).toContain(token);
    }
  });

  it("is the same box while the toolbar streams in", () => {
    expect(read("components/collections/toolbar.tsx")).toContain("FILTER_TOGGLE_CLASS_NAME");
    expect(read("components/collections/filters-client.tsx")).toContain("FILTER_TOGGLE_CLASS_NAME");
  });
});

// Liquid's filter-toggle-button: three centred lines, shorter each row, not a slider icon.
describe("Filters toggle icon", () => {
  it("draws Liquid's filter lines on the streamed button and its stand-in", () => {
    const icon = read("components/collections/filter-lines-icon.tsx");
    for (const line of [
      'x1="4" x2="20" y1="6" y2="6"',
      'x1="8" x2="16" y1="12" y2="12"',
      'x1="11" x2="13" y1="18" y2="18"',
    ]) {
      expect(icon).toContain(line);
    }
    for (const file of [
      "components/collections/toolbar.tsx",
      "components/collections/filters-client.tsx",
    ]) {
      const source = read(file);
      expect(source).toContain("<FilterLinesIcon />");
      expect(source).not.toContain("SlidersHorizontalIcon");
    }
  });
});
