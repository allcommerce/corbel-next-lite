import { isFilterInputActive, type ProductFilter } from "@shopify/hydrogen";

import type { ActiveFilterBadge, Filter, FilterValue, PriceRange } from "@/lib/filters/types";

export function getActiveFilterBadges(
  filters: Filter[],
  activeFilters: ProductFilter[],
): ActiveFilterBadge[] {
  const badges: ActiveFilterBadge[] = [];

  for (const filter of filters) {
    for (const value of filter.values) {
      if (!isFilterInputActive(activeFilters, value.input)) continue;
      badges.push({
        filterLabel: filter.label,
        label: value.label,
        paramKey: filter.paramKey,
        value: value.value,
      });
    }
  }

  return badges;
}

const AVAILABILITY_FILTER_ID = "filter.v.availability";

export function isAvailabilityFilter(filter: Pick<Filter, "id">): boolean {
  return filter.id === AVAILABILITY_FILTER_ID;
}

/** The availability facet's in-stock value, the one Liquid's "In stock only" switch toggles. */
export function inStockValue(filter: Filter): FilterValue | undefined {
  return filter.values.find((value) => {
    try {
      return (JSON.parse(value.input) as ProductFilter).available === true;
    } catch {
      return false;
    }
  });
}

export interface PriceDrafts {
  key: string;
  max: string;
  min: string;
}

/** The price fields after the applied price moved: the shopper's own commit keeps their typing, and any move settles its marker. */
export function syncPriceDrafts(
  drafts: PriceDrafts,
  applied: PriceDrafts,
  localCommitKey: string | null,
): { commitKey: string | null; drafts: PriceDrafts } {
  if (drafts.key === applied.key) return { commitKey: localCommitKey, drafts };
  return {
    commitKey: null,
    drafts: localCommitKey === applied.key ? { ...drafts, key: applied.key } : applied,
  };
}

/** The filters with the price range replaced; both bounds null drops it. */
export function withPriceFilter(
  filters: ProductFilter[],
  min: number | null,
  max: number | null,
): ProductFilter[] {
  const next = filters.filter((filter) => !filter.price);
  if (min === null && max === null) return next;
  return [
    ...next,
    { price: { ...(max !== null ? { max } : {}), ...(min !== null ? { min } : {}) } },
  ];
}

/** Liquid's price box placeholders: 0, and the range top rounded up to a whole unit. */
export function pricePlaceholders(range: PriceRange): { max: string; min: string } {
  return { max: range.max === undefined ? "" : String(Math.ceil(range.max)), min: "0" };
}
