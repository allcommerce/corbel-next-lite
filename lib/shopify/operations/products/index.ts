import { parseSortByValue } from "@shopify/hydrogen";
import type { ProductSortKeys } from "@shopify/hydrogen/storefront-api-types";

/** Maps a `sort_by` value to the catalog-wide `products` sort; the default is newest first, which only product webhooks reorder, so a cached first page and a live next page agree. */
export function toProductSort(sortBy: string | undefined): {
  reverse: boolean;
  sortKey: ProductSortKeys;
} {
  const parsed = sortBy ? parseSortByValue(sortBy) : undefined;
  switch (parsed?.sortKey) {
    case "BEST_SELLING":
    case "PRICE":
    case "TITLE":
      return { reverse: parsed.reverse, sortKey: parsed.sortKey };
    case "CREATED":
      return { reverse: parsed.reverse, sortKey: "CREATED_AT" };
    default:
      return { reverse: true, sortKey: "CREATED_AT" };
  }
}
