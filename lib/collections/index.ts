import {
  type CollectionState,
  getSortByValue,
  isFilterInputActive,
  parseCollectionParams,
  type ProductFilter,
  serializeCollectionParams,
} from "@shopify/hydrogen";

import type {
  BrowseResults,
  BrowseSource,
  BrowseState,
  Collection,
  SortValue,
} from "@/lib/collections/types";
import { shopConfig } from "@/lib/config";
import { summarizeText } from "@/lib/content";

// Liquid collection templates: products_per_page 24.
export const PRODUCTS_PER_PAGE = 24;

export const COLLECTIONS_PER_PAGE = 12;

/** Pages a numbered collection reaches: the Storefront API returns at most 250 products a request. */
export const COLLECTION_MAX_PAGES = Math.floor(250 / PRODUCTS_PER_PAGE);

/** Whether a collection pages by number rather than loading more. */
export function isPaginatedCollection(handle: string): boolean {
  return !shopConfig.collections.loadMoreHandles.includes(handle);
}

/** The numbered pages behind a total, within what a request can reach; an unknown total past 250 products reaches them all. */
export function collectionPageCount(total: number | null, hasNextPage = false): number {
  if (total === null) return hasNextPage ? COLLECTION_MAX_PAGES : 1;
  return Math.min(COLLECTION_MAX_PAGES, Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)));
}

/** One page of /collections: the whole list A–Z by title, as Shopify's `collections` object, then cut. */
export function paginateCollectionList<T extends { title: string }>(
  collections: T[],
  page: number,
  perPage = COLLECTIONS_PER_PAGE,
): { collections: T[]; pages: number } {
  const sorted = collections.toSorted((a, b) =>
    a.title.localeCompare(b.title, shopConfig.localization.locale),
  );
  return {
    collections: sorted.slice((page - 1) * perPage, page * perPage),
    pages: Math.max(1, Math.ceil(sorted.length / perPage)),
  };
}

/** The collections /collections shows, without the hidden (internal) handles. */
export function listedCollections<T extends { handle: string }>(
  collections: T[],
  hiddenHandles: readonly string[],
): T[] {
  const hidden = new Set(hiddenHandles);
  return collections.filter((collection) => !hidden.has(collection.handle));
}

/** Collections with no page, sitemap entry or /llms.txt link: the merchant's internal ones. */
export function hiddenCollectionHandles(): string[] {
  return shopConfig.collections.hiddenHandles;
}

export function isHiddenCollection(handle: string): boolean {
  return hiddenCollectionHandles().includes(handle);
}

const SCROLL_INTENT_KEYS = new Set([" ", "ArrowDown", "End", "PageDown"]);
const EDITABLE_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);
const SPACE_CONSUMING_TAGS = new Set(["BUTTON", "SUMMARY"]);

/** A key press that scrolls the page: fields keep every scroll key, buttons and summaries only Space. */
export function isScrollIntentKey({
  key,
  target,
}: {
  key: string;
  target: { isContentEditable: boolean; tagName: string } | null;
}): boolean {
  if (!SCROLL_INTENT_KEYS.has(key)) return false;
  if (!target) return true;
  if (target.isContentEditable || EDITABLE_TAGS.has(target.tagName)) return false;
  return !(key === " " && SPACE_CONSUMING_TAGS.has(target.tagName));
}

export function describeCollection(collection: Collection): string {
  return (
    summarizeText(collection.seo.description) ||
    summarizeText(collection.description) ||
    `Shop ${collection.title} at ${shopConfig.site.name}: browse products, compare prices, and check availability.`
  );
}

// Shopify `sort_by` values; "manual" means the collection's own order.
export const SORT_VALUES = [
  "manual",
  "relevance",
  "best-selling",
  "title-ascending",
  "title-descending",
  "price-ascending",
  "price-descending",
  "created-ascending",
  "created-descending",
] as const;

export const SORT_LABELS: Record<SortValue, string> = {
  "best-selling": "Best selling",
  "created-ascending": "Date, old to new",
  "created-descending": "Date, new to old",
  manual: "Featured",
  relevance: "Most relevant",
  "price-ascending": "Price, low to high",
  "price-descending": "Price, high to low",
  "title-ascending": "Alphabetically, A-Z",
  "title-descending": "Alphabetically, Z-A",
};

/** Hydrogen's `sort_by` for COLLECTION_DEFAULT; the menu's own-order option picks it, and browse URLs leave it out. */
export const COLLECTION_DEFAULT_SORT_BY = "collection-default";

/** A collection's own order, named after its admin sort, which the Storefront API does not expose; that sort then leaves the menu. */
export function collectionDefaultSort(handle: string): { label: string; sortExclude: SortValue[] } {
  const sortBy = shopConfig.collections.defaultSortBy[handle] ?? "manual";
  return {
    label: SORT_LABELS[sortBy],
    sortExclude: sortBy === "manual" ? [] : [sortBy],
  };
}

/** A browse search without `sort_by=collection-default`: the collection's own order needs no param. */
export function withoutCollectionDefaultSort(search: string): string {
  const prefix = search.startsWith("?") ? "?" : "";
  const params = new URLSearchParams(search);
  if (params.get("sort_by") !== COLLECTION_DEFAULT_SORT_BY) return search;
  params.delete("sort_by");
  const rest = params.toString();
  return rest ? `${prefix}${rest}` : "";
}

/** A browse change's search without `page`, so a new filter or sort opens on the first numbered page. */
export function withoutPageParam(search: string): string {
  const prefix = search.startsWith("?") ? "?" : "";
  const params = new URLSearchParams(search);
  if (!params.has("page")) return search;
  params.delete("page");
  const rest = params.toString();
  return rest ? `${prefix}${rest}` : "";
}

/** /collections/all with no `sort_by`: Liquid's default collection template opens the catalog A–Z. */
export const ALL_PRODUCTS_DEFAULT_SORT = "title-ascending" satisfies SortValue;

// Storefront `search` only sorts by RELEVANCE and PRICE.
export const SEARCH_SORT_EXCLUDE: SortValue[] = [
  "relevance",
  "best-selling",
  "created-ascending",
  "created-descending",
  "title-ascending",
  "title-descending",
];

/** The sort menu's values: `filteredExclude` drops sorts the filtered query cannot apply, only while filters are active. */
export function browseSortValues({
  defaultSort,
  exclude = [],
  filteredExclude = [],
  isFiltered,
}: {
  /** The unfiltered order without `sort_by`; it stands in for Featured, which the menu then drops. */
  defaultSort?: SortValue;
  exclude?: SortValue[];
  filteredExclude?: SortValue[];
  isFiltered: boolean;
}): SortValue[] {
  const hidden = isFiltered ? [...exclude, ...filteredExclude] : [...exclude];
  if (defaultSort && !isFiltered) hidden.push("manual");
  return SORT_VALUES.filter((value) => !hidden.includes(value));
}

/** The order in effect: the picked one, else the default sort while unfiltered (which also stands in for a hidden Featured), else the store's own. */
export function currentSortValue(
  picked: SortValue | undefined,
  { defaultSort, isFiltered }: { defaultSort?: SortValue; isFiltered: boolean },
): SortValue {
  if (defaultSort && !isFiltered && (picked === undefined || picked === "manual"))
    return defaultSort;
  return picked ?? "manual";
}

/** /collections/all's catalog order: no `sort_by`, or the Featured its menu hides, opens A–Z. */
export function allProductsSort(sort: string | undefined): string {
  return sort === undefined || sort === "manual" ? ALL_PRODUCTS_DEFAULT_SORT : sort;
}

/** The order a Select change asks for; a cleared Select returns to the page's default before the store's own. */
export function pickedSortValue(value: SortValue | null, defaultSort?: SortValue): SortValue {
  return value ?? defaultSort ?? "manual";
}

/** The menu's selected value: a sort the active filters hide shows as the first offered one, which the query falls back to. */
export function shownSortValue(current: SortValue, options: readonly SortValue[]): SortValue {
  return options.includes(current) ? current : (options[0] ?? current);
}

export function getBrowseSort(
  state: Pick<CollectionState, "reverse" | "sortKey">,
): string | undefined {
  return state.sortKey ? getSortByValue(state.sortKey, state.reverse) : undefined;
}

export function resolveBrowseParams(search: string | URLSearchParams): BrowseState {
  const state = parseCollectionParams(
    typeof search === "string" ? new URLSearchParams(search) : search,
  );
  return {
    dataSearch: serializeCollectionParams(state).toString(),
    filters: state.filters,
    sort: getBrowseSort(state),
  };
}

export function getBrowseSearch(
  state: Pick<CollectionState, "filters" | "reverse" | "sortKey">,
): string {
  return withoutCollectionDefaultSort(serializeCollectionParams(state).toString());
}

export function parseFilterInput(input: string): ProductFilter | undefined {
  try {
    return JSON.parse(input) as ProductFilter;
  } catch {
    return undefined;
  }
}

/** The search page's results; /collections/all also browses through search once filtered, without a query. */
export function isSearchPageSource(source: BrowseSource): boolean {
  return source.type === "search" && source.query !== undefined;
}

/** Where a numbered grid's pager links, its filters and sort kept; null for a source that only loads more. */
export function browsePagesBasePath({
  dataSearch,
  source,
}: Pick<BrowseResults, "dataSearch" | "source">): string | null {
  if (source.type === "collection") {
    return `/collections/${source.collection}${dataSearch ? `?${dataSearch}` : ""}`;
  }
  if (source.type === "search" && source.query) {
    const params = new URLSearchParams({ q: source.query, type: "product" });
    return `/search?${params.toString()}${dataSearch ? `&${dataSearch}` : ""}`;
  }
  return null;
}

/** Set on <html> by a press on a Filters button; the drawer opens once it mounts and clears it. */
export const FILTER_SHEET_REQUESTED_ATTRIBUTE = "data-filter-sheet-requested";

/** Records a Filters press from React; after client navigation the inline press script never runs. */
export function requestFilterSheet(
  root: Pick<Element, "setAttribute"> = document.documentElement,
): void {
  root.setAttribute(FILTER_SHEET_REQUESTED_ATTRIBUTE, "");
}

/** Inline, so a press before hydration or while the toolbar streams in is not lost; Filters buttons carry data-filter-sheet-trigger. */
export const FILTER_SHEET_PRESS_SCRIPT = `(function(r){if(r.hasAttribute("data-filter-sheet-listening"))return;r.setAttribute("data-filter-sheet-listening","");document.addEventListener("click",function(e){if(e.target instanceof Element&&e.target.closest("[data-filter-sheet-trigger]"))r.setAttribute("data-filter-sheet-requested","")},true)})(document.documentElement);`;

const AVAILABILITY_FILTER_ID = "filter.v.availability";

/** One browse result, as the grid that renders it is keyed: a new source or search remounts the grid. */
export function browseResultKey({
  dataSearch,
  source,
}: Pick<BrowseResults, "dataSearch" | "source">) {
  return `${JSON.stringify(source)}?${dataSearch}`;
}

/** Products on screen: the grid's count once it has reported for this result, else the first page's. */
export function shownProductCount(
  initial: number,
  resultKey: string,
  loaded: { count: number; key: string } | null | undefined,
): number {
  return loaded?.key === resultKey ? Math.max(initial, loaded.count) : initial;
}

/** Matches behind a first page: Shopify's total, a lone page's length, else the availability counts (in + out of stock). */
export function browseResultTotal({
  dataSearch,
  facets,
  pageInfo,
  products,
  total,
}: Pick<BrowseResults, "dataSearch" | "facets" | "pageInfo" | "products" | "total">):
  | number
  | null {
  if (total !== undefined) return total;
  if (!pageInfo.hasNextPage) return products.length;
  const availability = facets.filters.find((filter) => filter.id === AVAILABILITY_FILTER_ID);
  if (!availability || availability.values.length === 0) return null;
  const active = resolveBrowseParams(dataSearch).filters;
  const selected = availability.values.filter((value) => isFilterInputActive(active, value.input));
  return (selected.length > 0 ? selected : availability.values).reduce(
    (sum, value) => sum + value.count,
    0,
  );
}
