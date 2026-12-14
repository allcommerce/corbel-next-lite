/** Liquid's card grid: 40px between rows, 48px from 750px, where the columns also move 16px to 20px apart. The row gap is --card-row-gap, which card rows (app/corbel-theme.css) move under each card. */
export const BROWSE_GRID_GAP =
  "gap-x-4 gap-y-(--card-row-gap) [--card-row-gap:2.5rem] min-[750px]:gap-x-5 min-[750px]:[--card-row-gap:3rem]";

// Liquid's search grid: 12px between columns on phones, no density choice, 4 columns from 990px or 3 beside the filters.
export const SEARCH_GRID_CLASS =
  "gap-x-3 min-[750px]:gap-x-5 min-[990px]:grid-cols-4 min-[990px]:in-data-filter-column:grid-cols-3";
