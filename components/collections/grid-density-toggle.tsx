"use client";

import { useSyncExternalStore } from "react";

import {
  DEFAULT_GRID_DENSITY,
  defaultGridDensity,
  GRID_DENSITIES,
  GRID_DENSITY_STORAGE_KEY,
  toGridDensity,
  WIDE_GRID_MIN_WIDTH,
} from "@/lib/collections/grid-density";
import type { GridDensity } from "@/lib/collections/grid-density/types";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // A choice made in another tab applies here too.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== GRID_DENSITY_STORAGE_KEY) return;
    const density = toGridDensity(event.newValue);
    if (density) document.documentElement.dataset.gridCols = density;
    else delete document.documentElement.dataset.gridCols;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  const wide = window.matchMedia(`(min-width: ${WIDE_GRID_MIN_WIDTH}px)`);
  wide.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
    wide.removeEventListener("change", onChange);
  };
}

function readDensity(): GridDensity {
  return (
    toGridDensity(document.documentElement.dataset.gridCols) ??
    defaultGridDensity(
      window.innerWidth,
      document.querySelector("[data-filter-column]") !== null,
      document.querySelector("[data-wide-grid]") !== null,
    )
  );
}

function applyDensity(density: GridDensity) {
  document.documentElement.dataset.gridCols = density;
  try {
    localStorage.setItem(GRID_DENSITY_STORAGE_KEY, density);
  } catch {
    // Storage blocked: the choice still applies until the next full load.
  }
  for (const listener of listeners) listener();
}

// The Liquid theme's grid icons: vertical bars, one per column; horizontal rows for the list.
const BARS: Record<GridDensity, string> = {
  "2": "M7 5v14M17 5v14",
  "3": "M5 5v14M12 5v14M19 5v14",
  "4": "M4.5 5v14M9.5 5v14M14.5 5v14M19.5 5v14",
  list: "M5 6h14M5 12h14M5 18h14",
};

/** Column picker for the product grid; wide screens only, where the columns can change. */
export function GridDensityToggle() {
  const current = useSyncExternalStore(subscribe, readDensity, () => DEFAULT_GRID_DENSITY);
  return (
    <div
      aria-label="Grid columns"
      className="hidden items-center gap-1 min-[990px]:flex"
      role="group"
    >
      {GRID_DENSITIES.map((density) => (
        <button
          aria-label={density === "list" ? "List view" : `${density} columns`}
          aria-pressed={current === density}
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg border border-input transition-[border-color,box-shadow] hover:border-muted-foreground aria-pressed:border-foreground aria-pressed:shadow-[inset_0_0_0_1px_var(--foreground)]"
          key={density}
          onClick={() => applyDensity(density)}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth={1.25}
            viewBox="0 0 24 24"
          >
            <path d={BARS[density]} vectorEffect="non-scaling-stroke" />
          </svg>
        </button>
      ))}
    </div>
  );
}
