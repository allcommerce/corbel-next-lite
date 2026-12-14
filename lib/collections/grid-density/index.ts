import type { GridDensity } from "./types";

/** The toggle's choices, in the Liquid theme's order. */
export const GRID_DENSITIES: ReadonlyArray<GridDensity> = ["4", "3", "2", "list"];

/** Server render's guess; the browser picks by width through `defaultGridDensity`. */
export const DEFAULT_GRID_DENSITY: GridDensity = "4";

/** Viewport width from which the grid defaults to 4 columns; narrower, the sidebar leaves room for 3. */
export const WIDE_GRID_MIN_WIDTH = 1280;

export const GRID_DENSITY_STORAGE_KEY = "corbel-grid-density";

/** Beside the filter column the grid stays at 3 columns at every width, as on the Liquid demo's sidebar collection; a rail-free collection (`wideGrid`) has 4 at every width the toggle shows. */
export function defaultGridDensity(
  viewportWidth: number,
  besideFilters = false,
  wideGrid = false,
): GridDensity {
  if (wideGrid) return "4";
  return viewportWidth >= WIDE_GRID_MIN_WIDTH && !besideFilters ? "4" : "3";
}

export function toGridDensity(value: unknown): GridDensity | null {
  return GRID_DENSITIES.find((density) => density === value) ?? null;
}

/** Runs in <head>: puts the saved choice on <html data-grid-cols> before the grid paints, so it never shifts. */
export const GRID_DENSITY_SCRIPT = `try{var v=localStorage.getItem(${JSON.stringify(GRID_DENSITY_STORAGE_KEY)});if(${JSON.stringify(GRID_DENSITIES)}.indexOf(v)>-1)document.documentElement.dataset.gridCols=v}catch(e){}`;
