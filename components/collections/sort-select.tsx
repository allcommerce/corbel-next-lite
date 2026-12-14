"use client";

import { getSortByValue } from "@shopify/hydrogen";
import { useCollection, useCollectionActions } from "@shopify/hydrogen/react";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useId } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  browseSortValues,
  COLLECTION_DEFAULT_SORT_BY,
  currentSortValue,
  pickedSortValue,
  shownSortValue,
  SORT_LABELS,
} from "@/lib/collections";
import type { SortValue } from "@/lib/collections/types";

interface CollectionsSortSelectProps {
  defaultSort?: SortValue;
  exclude?: SortValue[];
  filteredExclude?: SortValue[];
  /** The collection's own order: "Featured" unless `collectionDefaultSort` names its admin sort; search calls it relevance. */
  manualLabel?: string;
}

export function CollectionsSortSelect({
  defaultSort,
  exclude,
  filteredExclude,
  manualLabel,
}: CollectionsSortSelectProps = {}) {
  const { filters, reverse, sortKey, status } = useCollection();
  const { setSortByValue } = useCollectionActions();
  const sortBy = sortKey ? getSortByValue(sortKey, reverse) : undefined;
  const isFiltered = filters.length > 0;
  const options = browseSortValues({ defaultSort, exclude, filteredExclude, isFiltered });
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const labels = manualLabel ? { ...SORT_LABELS, manual: manualLabel } : SORT_LABELS;
  return (
    <SortBar labelId={labelId}>
      <Select
        items={labels}
        value={shownSortValue(
          currentSortValue(
            sortBy === COLLECTION_DEFAULT_SORT_BY ? "manual" : (sortBy as SortValue),
            {
              defaultSort,
              isFiltered,
            },
          ),
          options,
        )}
        onValueChange={(value) => {
          const picked = pickedSortValue(value, defaultSort);
          // MANUAL is not the admin's order; COLLECTION_DEFAULT is, and its URL carries no sort_by.
          setSortByValue(picked === "manual" ? COLLECTION_DEFAULT_SORT_BY : picked);
        }}
        disabled={status === "loading"}
      >
        <SelectTrigger
          aria-labelledby={`${labelId} ${valueId}`}
          className={cn(SORT_BOX_CLASS_NAME, SORT_CHEVRON_CLASS_NAME)}
        >
          <span className="flex min-w-0 flex-1 gap-1">
            <SortBoxPrefix />
            <SelectValue className="min-w-0 truncate" id={valueId} />
          </span>
        </SelectTrigger>
        <SelectContent>
          {options.map((value) => (
            <SelectItem key={value} value={value}>
              {labels[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SortBar>
  );
}

/**
 * Liquid's `.sort-bar__value`: as wide as the order it names from 750px ("Relevance" 115px, "Best selling" 123px),
 * full width on phones; 16px before the value (12px below 990px), 32px after it (12px edge, 16px chevron, 4px gap).
 */
const SORT_BOX_CLASS_NAME =
  "h-auto min-h-11 w-full min-w-0 cursor-pointer gap-1 rounded-lg border-input bg-transparent py-2 ps-4 pe-3 max-[990px]:ps-3 text-sm text-foreground shadow-none transition-colors hover:border-foreground focus-visible:border-foreground in-data-[theme=dark]:bg-surface min-[750px]:w-auto max-[990px]:text-xs max-[990px]:font-medium max-[990px]:tracking-[0.08em] max-[990px]:uppercase max-[750px]:text-sm max-[750px]:tracking-normal max-[750px]:normal-case";

// Liquid's chevron is a solid #6B6B6B stroke, the muted text colour, not a faded one.
const SORT_CHEVRON_CLASS_NAME = "[&_svg]:opacity-100";

function SortBar({ children, labelId }: { children: ReactNode; labelId?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 max-[750px]:flex-1">
      <span
        className="text-sm whitespace-nowrap text-muted-foreground max-[750px]:sr-only"
        id={labelId}
      >
        Sort by:
      </span>
      {children}
    </div>
  );
}

// Phones hide the outside label, so the box names itself, as in the Liquid toolbar.
function SortBoxPrefix() {
  return (
    <span aria-hidden="true" className="hidden shrink-0 text-muted-foreground max-[750px]:inline">
      Sort by:
    </span>
  );
}

/** The sort box before the browse state streams in: same label and size, no value yet. */
export function SortSelectFallback() {
  return (
    <SortBar>
      <div
        aria-hidden="true"
        // The skeleton has no order to fit, so it holds a typical one's width.
        className={cn(
          SORT_BOX_CLASS_NAME,
          "flex items-center justify-between border min-[750px]:w-34",
        )}
      >
        <SortBoxPrefix />
        <ChevronDownIcon className="ms-auto size-4 text-muted-foreground" />
      </div>
    </SortBar>
  );
}
