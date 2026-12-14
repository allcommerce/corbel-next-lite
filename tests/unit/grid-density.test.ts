import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import {
  defaultGridDensity,
  GRID_DENSITIES,
  GRID_DENSITY_SCRIPT,
  GRID_DENSITY_STORAGE_KEY,
  toGridDensity,
} from "@/lib/collections/grid-density";

function runScript(saved: string | null, throws = false) {
  const dataset: Record<string, string> = {};
  runInNewContext(GRID_DENSITY_SCRIPT, {
    document: { documentElement: { dataset } },
    localStorage: {
      getItem: (key: string) => {
        if (throws) throw new Error("blocked");
        return key === GRID_DENSITY_STORAGE_KEY ? saved : null;
      },
    },
  });
  return dataset.gridCols;
}

describe("grid density", () => {
  it("accepts only the offered column counts", () => {
    expect(toGridDensity("3")).toBe("3");
    expect(toGridDensity("list")).toBe("list");
    expect(toGridDensity("5")).toBeNull();
    expect(toGridDensity(null)).toBeNull();
  });

  it("applies a saved choice before paint and ignores anything else", () => {
    expect(runScript("2")).toBe("2");
    expect(runScript("list")).toBe("list");
    expect(runScript("5")).toBeUndefined();
    expect(runScript(null)).toBeUndefined();
  });

  it("does nothing when storage is blocked", () => {
    expect(runScript("2", true)).toBeUndefined();
  });

  it("defaults to 3 columns beside the sidebar below 1280px and 4 from there", () => {
    expect(defaultGridDensity(1024)).toBe("3");
    expect(defaultGridDensity(1279)).toBe("3");
    expect(defaultGridDensity(1280)).toBe("4");
  });

  it("has 4 columns from 990px on a rail-free collection, as Liquid's default template", async () => {
    expect(defaultGridDensity(1024, false, true)).toBe("4");
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("app/corbel-theme.css", "utf8");
    const narrow = css.slice(css.indexOf("@media (min-width: 990px) {\n  [data-browse-grid]"));
    expect(narrow).toContain(
      `[data-wide-grid] [data-browse-grid] {\n    grid-template-columns: repeat(var(--browse-grid-cols, ${defaultGridDensity(990, false, true)})`,
    );
    const page = readFileSync("components/collections/collection-page.tsx", "utf8");
    expect(page).toContain('data-wide-grid="collection"');
  });

  it("stays at 3 columns beside the filter column, as the Liquid demo's sidebar collection does", () => {
    expect(defaultGridDensity(1440, true)).toBe("3");
    expect(defaultGridDensity(1024, true)).toBe("3");
  });
});

describe("grid density CSS", () => {
  it("defaults to the toggle's default at each breakpoint", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("app/corbel-theme.css", "utf8");
    const narrow = css.slice(css.indexOf("@media (min-width: 990px) {\n  [data-browse-grid]"));
    expect(narrow).toContain(`repeat(var(--browse-grid-cols, ${defaultGridDensity(990)})`);
    const wide = css.slice(css.indexOf("@media (min-width: 1280px) {\n  [data-browse-grid]"));
    expect(wide).toContain(`repeat(var(--browse-grid-cols, ${defaultGridDensity(1280)})`);
    expect(wide).toContain(
      `[data-filter-column] [data-browse-grid] {\n    grid-template-columns: repeat(var(--browse-grid-cols, ${defaultGridDensity(1280, true)})`,
    );
    expect(css.indexOf("@media (min-width: 1280px) {\n  [data-browse-grid]")).toBeGreaterThan(
      css.indexOf("@media (min-width: 990px) {\n  [data-browse-grid]"),
    );
  });

  it("pins every pickable density, so a choice beats the width default at any width", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("app/corbel-theme.css", "utf8");
    for (const density of GRID_DENSITIES) {
      const columns = density === "list" ? "1" : density;
      expect(css).toMatch(
        new RegExp(
          String.raw`html\[data-grid-cols="${density}"\] \{\s*--browse-grid-cols: ${columns};`,
        ),
      );
    }
  });
});
