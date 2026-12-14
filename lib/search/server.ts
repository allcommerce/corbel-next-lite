import { cache } from "react";

import { COLLECTION_MAX_PAGES, PRODUCTS_PER_PAGE } from "@/lib/collections";
import type { BrowseResults, BrowseState } from "@/lib/collections/types";
import type { CommerceLocale } from "@/lib/config/types";
import {
  SEARCH_ALL_MAX_PAGES,
  SEARCH_ALL_PER_PAGE,
  searchAllSlices,
  searchPageCount,
} from "@/lib/search";
import type { SearchAllPage } from "@/lib/search/types";
import {
  fetchSearchFacets,
  fetchSearchIndexProducts,
} from "@/lib/shopify/operations/products/server";
import { fetchSearchContent } from "@/lib/shopify/operations/search/server";

export async function fetchSearchResults({
  locale,
  query,
  statePromise,
}: {
  locale: CommerceLocale;
  query?: string;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch, filters, sort } = await statePromise;
  const [{ pageInfo, products }, { facets, total }] = await Promise.all([
    fetchSearchIndexProducts({
      filters,
      limit: PRODUCTS_PER_PAGE,
      locale,
      query,
      sortKey: sort,
    }),
    fetchSearchFacets({
      filters,
      locale,
      query,
    }),
  ]);
  return {
    dataSearch,
    facets,
    pageInfo,
    products,
    source: { query, type: "search" },
    total,
  };
}

/**
 * One numbered page of the Products tab, Liquid's `paginate search.results by 24`: the first `page * 24` products in
 * one request, as a search cursor only resumes at its first page size; a page past the last shows the last one.
 */
export async function fetchSearchProductsPage({
  locale,
  page,
  query,
  statePromise,
}: {
  locale: CommerceLocale;
  page: number;
  query: string;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch, filters, sort } = await statePromise;
  const limit = Math.min(page, COLLECTION_MAX_PAGES) * PRODUCTS_PER_PAGE;
  const [{ pageInfo, products }, { facets, total }] = await Promise.all([
    fetchSearchIndexProducts({ filters, limit, locale, query, sortKey: sort }),
    fetchSearchFacets({ filters, locale, query }),
  ]);
  const shown = Math.min(
    page,
    COLLECTION_MAX_PAGES,
    Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE)),
  );
  // Numbered pages reach 250 products a request; a larger search loads more from page 1 so every product stays reachable.
  const loadsMore =
    shown === 1 && total !== undefined && total > COLLECTION_MAX_PAGES * PRODUCTS_PER_PAGE;
  return {
    dataSearch,
    facets,
    page: loadsMore ? undefined : shown,
    pageInfo,
    products: products.slice((shown - 1) * PRODUCTS_PER_PAGE, shown * PRODUCTS_PER_PAGE),
    source: { query, type: "search" },
    // A list that ran out before the limit has counted itself; Shopify's totalCount can disagree with it.
    total: products.length < limit ? products.length : total,
  };
}

/**
 * One page of the All tab: Liquid pages `search.results`, which holds every matching product and at most two pages
 * and articles, those on Shopify's first page of a search over every type.
 */
export async function fetchSearchAllPage({
  locale,
  page,
  query,
}: {
  locale: CommerceLocale;
  page: number;
  query: string;
}): Promise<SearchAllPage> {
  // Every page's products lie within the first `end`, one request: a search cursor only resumes at its first page
  // size, so a deeper page would walk cursors request by request. Past the last reachable page one product still
  // counts the title.
  const reachable = page <= SEARCH_ALL_MAX_PAGES;
  const end = reachable ? page * SEARCH_ALL_PER_PAGE : 1;
  const [facets, { products }, { results: listed }] = await Promise.all([
    fetchSearchFacets({ locale, query }),
    fetchSearchIndexProducts({ limit: end, locale, query }),
    // The same first page of a search over every type: its pages and articles, products dropped.
    fetchSearchContent({
      first: SEARCH_ALL_PER_PAGE,
      locale,
      query,
      types: ["page", "article"],
      withProducts: true,
    }),
  ]);
  // A list that ran out before `end` has counted itself; Shopify's totalCount can disagree with it.
  const productTotal = products.length < end ? products.length : facets.total;
  const slices = reachable
    ? searchAllSlices({ contentCount: listed.length, page, productTotal })
    : { content: null, products: null };
  const total = productTotal + listed.length;
  return {
    content: slices.content ? listed : [],
    page,
    pages: Math.min(searchPageCount(total), SEARCH_ALL_MAX_PAGES),
    products: slices.products
      ? products.slice(slices.products.start, slices.products.start + slices.products.count)
      : [],
    total,
  };
}

// React's cache keys on argument identity, so the request-scoped memo takes primitives.
const searchAllPageOnce = cache(
  (
    country: CommerceLocale["country"],
    language: CommerceLocale["language"],
    page: number,
    query: string,
  ) => fetchSearchAllPage({ locale: { country, language }, page, query }),
);

/** fetchSearchAllPage once per request: the page and its document title read the same results. */
export function readSearchAllPage({
  locale,
  page,
  query,
}: {
  locale: CommerceLocale;
  page: number;
  query: string;
}): Promise<SearchAllPage> {
  return searchAllPageOnce(locale.country, locale.language, page, query);
}
