import { cn } from "cn";
import type { ReactNode } from "react";

import { ProductsGridSkeleton } from "@/components/product/products-grid";
import { FILTER_SHEET_PRESS_SCRIPT, PRODUCTS_PER_PAGE } from "@/lib/collections";
import type { SortValue } from "@/lib/collections/types";

import { CollectionFilterTriggerLabel } from "./collection-browse-provider";
import { FilterLinesIcon } from "./filter-lines-icon";
import { FILTER_TOGGLE_CLASS_NAME, FILTER_TOGGLE_LABEL_CLASS_NAME } from "./filter-toggle";
import { ClearFiltersLink, FilterSheet, PendingFilterSheetTrigger } from "./filters-client";
import { GridDensityToggle } from "./grid-density-toggle";
import { CollectionsSortSelect, SortSelectFallback } from "./sort-select";

interface BrowseToolbarProps {
  defaultSort?: SortValue;
  filters: ReactNode;
  filtersInSidebar?: boolean;
  filteredSortExclude?: SortValue[];
  /** The column-count buttons; Liquid's search toolbar has none. */
  gridDensity?: boolean;
  manualSortLabel?: string;
  resultCount?: ReactNode;
  /** "N products", the phone toolbar's count under the rule. */
  shortCount?: ReactNode;
  sortExclude?: SortValue[];
}

export function BrowseToolbar({
  defaultSort,
  filteredSortExclude,
  filters,
  filtersInSidebar,
  gridDensity = true,
  manualSortLabel,
  resultCount,
  shortCount,
  sortExclude,
}: BrowseToolbarProps) {
  return (
    <ToolbarLayout
      filterSheet={
        <>
          <FilterSheet
            label="Filters"
            trigger={
              <button
                data-filter-sheet-trigger
                type="button"
                className={cn(FILTER_TOGGLE_CLASS_NAME, filtersInSidebar && "min-[990px]:hidden")}
              >
                <FilterLinesIcon />
                <CollectionFilterTriggerLabel
                  className={FILTER_TOGGLE_LABEL_CLASS_NAME}
                  label="Filters"
                />
              </button>
            }
          >
            {filters}
          </FilterSheet>
          <ClearFiltersLink />
        </>
      }
      gridDensity={gridDensity}
      resultCount={resultCount}
      shortCount={shortCount}
      sortSelect={
        <CollectionsSortSelect
          defaultSort={defaultSort}
          exclude={sortExclude}
          filteredExclude={filteredSortExclude}
          manualLabel={manualSortLabel}
        />
      }
    />
  );
}

interface BrowseToolbarFallbackProps {
  filtersInSidebar?: boolean;
  resultCount?: ReactNode;
  shortCount?: ReactNode;
}

/** The toolbar before the browse state streams in, box for box. */
export function BrowseToolbarFallback({
  filtersInSidebar,
  resultCount,
  shortCount,
}: BrowseToolbarFallbackProps) {
  return (
    <ToolbarLayout
      filterSheet={
        <PendingFilterSheetTrigger
          className={filtersInSidebar ? "min-[990px]:hidden" : undefined}
        />
      }
      resultCount={resultCount}
      shortCount={shortCount}
      sortSelect={<SortSelectFallback />}
    />
  );
}

export function BrowseFallback(props: BrowseToolbarFallbackProps) {
  return (
    <>
      <BrowseToolbarFallback {...props} />
      <ProductsGridSkeleton
        browseGrid
        count={PRODUCTS_PER_PAGE}
        className="min-[750px]:grid-cols-3"
      />
    </>
  );
}

interface ToolbarLayoutProps {
  filterSheet: ReactNode;
  gridDensity?: boolean;
  resultCount?: ReactNode;
  shortCount?: ReactNode;
  sortSelect: ReactNode;
}

// Liquid's toolbar: Filters and the count at the start, sort and density at the end, over a rule; phones put "N products" under it.
function ToolbarLayout({
  filterSheet,
  gridDensity = true,
  resultCount,
  shortCount,
  sortSelect,
}: ToolbarLayoutProps) {
  return (
    <div className="grid">
      <div className="flex items-center gap-2 border-b border-border pb-3 min-[750px]:pb-4 min-[750px]:gap-4">
        <script
          // oxlint-disable-next-line react/no-danger -- a fixed inline script with no shop or visitor input.
          dangerouslySetInnerHTML={{ __html: FILTER_SHEET_PRESS_SCRIPT }}
        />
        <div className="flex min-w-0 items-center gap-2 min-[750px]:gap-3 min-[990px]:gap-6">
          {filterSheet}
          {resultCount !== undefined && (
            // The count streams in after the shell; from 990px its reserved width keeps the controls still, narrower it gives way first.
            <p className="hidden min-w-0 truncate text-sm text-muted-foreground min-[750px]:block min-[990px]:min-w-44">
              {resultCount}
            </p>
          )}
        </div>
        <div className="ms-auto flex min-w-0 items-center gap-4 max-[750px]:flex-1">
          {sortSelect}
          {gridDensity && <GridDensityToggle />}
        </div>
      </div>
      {shortCount === undefined ? null : (
        // Fixed height: the count streams in under a row that must not move the grid.
        <p
          className="box-content h-[1.2rem] pt-3 text-end text-xs leading-[1.6] text-muted-foreground min-[750px]:hidden"
          data-slot="toolbar-short-count"
        >
          {shortCount}
        </p>
      )}
    </div>
  );
}
