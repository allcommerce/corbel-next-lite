import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  ALL_PRODUCTS_DEFAULT_SORT,
  allProductsSort,
  describeCollection,
  isHiddenCollection,
  COLLECTION_MAX_PAGES,
  PRODUCTS_PER_PAGE,
  resolveBrowseParams,
} from "@/lib/collections";
import type {
  BrowseResults,
  BrowseState,
  Collection,
  CollectionWithThumbnail,
} from "@/lib/collections/types";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { tagProducts } from "@/lib/product/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { getNumericShopifyId } from "@/lib/shopify/id/server";
import {
  fetchCollection,
  fetchCollections,
  fetchCollectionsListing,
} from "@/lib/shopify/operations/collections/server";
import {
  fetchAllProducts,
  fetchCollectionProducts,
  fetchSearchFacets,
} from "@/lib/shopify/operations/products/server";

// /collections/all is a local virtual collection with no Storefront API equivalent.
export const ALL_PRODUCTS_HANDLE = "all";

function tagCollections(collections: Array<{ id?: string | null }>): void {
  for (const collection of collections) {
    const numericId = collection.id ? getNumericShopifyId(collection.id) : null;
    if (numericId) cacheTag(CACHE_TAGS.collection(numericId));
  }
}

export async function getCollections(params: {
  limit?: number;
  locale: CommerceLocale;
}): Promise<Collection[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.collections, CACHE_TAGS.collectionsIndex);

  const collections = await fetchCollections(params);
  tagCollections(collections);
  return collections;
}

export async function getCollection(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<Collection | undefined> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.collections, CACHE_TAGS.collectionHandle(params.handle));
  if (isHiddenCollection(params.handle)) return undefined;

  const collection = await fetchCollection(params);
  // A missing handle has no ID to tag, so the creates and handle changes that can fill it refresh the index.
  if (collection) tagCollections([collection]);
  else cacheTag(CACHE_TAGS.collectionsIndex);
  return collection;
}

export async function getCollectionsListing(params: {
  limit?: number;
  locale: CommerceLocale;
}): Promise<CollectionWithThumbnail[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.collections, CACHE_TAGS.collectionsIndex);

  const collections = await fetchCollectionsListing(params);
  tagCollections(collections);
  // Thumbnails fall back to product imagery, so product updates must refresh the listing.
  tagProducts(
    collections.flatMap((collection) =>
      collection.thumbnailProductId ? [{ id: collection.thumbnailProductId }] : [],
    ),
  );
  return collections;
}

export async function readBrowseState(
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>,
): Promise<BrowseState> {
  return resolveBrowseParams(recordToSearchParams(await searchParamsPromise));
}

function recordToSearchParams(
  record: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  return params;
}

// The default view, unfiltered and in its default sort: Search & Discovery edits send no webhook, so they appear once a product or collection webhook refreshes it, and Load more's product dedupe absorbs cursor drift.
export async function getCollectionResults(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<BrowseResults> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(
    CACHE_TAGS.collections,
    CACHE_TAGS.collectionHandle(params.handle),
    CACHE_TAGS.productsIndex,
  );

  const { collectionId, facets, pageInfo, products, total } = await fetchCollectionProducts({
    collection: params.handle,
    limit: PRODUCTS_PER_PAGE,
    locale: params.locale,
  });
  if (collectionId) tagCollections([{ id: collectionId }]);
  else cacheTag(CACHE_TAGS.collectionsIndex);
  tagProducts(products);
  return {
    dataSearch: "",
    facets,
    pageInfo,
    products,
    source: { collection: params.handle, type: "collection" },
    total,
  };
}

export async function getAllProductsResults(params: {
  locale: CommerceLocale;
}): Promise<BrowseResults> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.productsIndex);

  const [{ pageInfo, products }, { facets, total }] = await Promise.all([
    fetchAllProducts({
      limit: PRODUCTS_PER_PAGE,
      locale: params.locale,
      sortKey: ALL_PRODUCTS_DEFAULT_SORT,
    }),
    fetchSearchFacets({ locale: params.locale }),
  ]);
  tagProducts(products);
  return { dataSearch: "", facets, pageInfo, products, source: { type: "products" }, total };
}

// Sorted /collections/all; filtered views need `search`, the only catalog-wide query that takes product filters.
export async function fetchAllProductsResults({
  locale,
  statePromise,
}: {
  locale: CommerceLocale;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch, sort } = await statePromise;
  const [{ pageInfo, products }, { facets, total }] = await Promise.all([
    fetchAllProducts({
      limit: PRODUCTS_PER_PAGE,
      locale,
      sortKey: allProductsSort(sort),
    }),
    fetchSearchFacets({ locale }),
  ]);
  return { dataSearch, facets, pageInfo, products, source: { type: "products" }, total };
}

// Filtered and sorted views stay live; a cache entry per combination would rarely be reused.
export async function fetchCollectionResults({
  handle,
  locale,
  statePromise,
}: {
  handle: string;
  locale: CommerceLocale;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch, filters, sort } = await statePromise;
  const { facets, pageInfo, products, total } = await fetchCollectionProducts({
    collection: handle,
    filters,
    limit: PRODUCTS_PER_PAGE,
    locale,
    sortKey: sort,
  });
  return {
    dataSearch,
    facets,
    pageInfo,
    products,
    source: { collection: handle, type: "collection" },
    total,
  };
}

export async function getAllProductsCollection(): Promise<Collection> {
  const title = "Products";
  const description = "";
  return {
    handle: ALL_PRODUCTS_HANDLE,
    title,
    description,
    image: null,
    path: `/collections/${ALL_PRODUCTS_HANDLE}`,
    seo: {
      description: `Browse every product at ${shopConfig.site.name}: compare prices and check availability.`,
      title,
    },
  };
}

function browseMetadata(handle: string, title: string, description: string): Metadata {
  const url = `/collections/${handle}`;
  return {
    title,
    description,
    alternates: buildAlternates({ pathname: url }),
    openGraph: buildOpenGraph({ title, description, url, type: "website" }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-default.png"],
    },
  };
}

export async function getCollectionMetadata(
  handle: string,
  locale: CommerceLocale,
): Promise<Metadata> {
  const collection = await getCollection({ handle, locale });
  if (!collection) return browseMetadata(handle, "Collection", "Browse collection products.");
  return browseMetadata(collection.handle, collection.seo.title, describeCollection(collection));
}

export async function getAllProductsMetadata(): Promise<Metadata> {
  return browseMetadata(
    ALL_PRODUCTS_HANDLE,
    "Products",
    describeCollection(await getAllProductsCollection()),
  );
}

/** Page `page` of a collection paged by number: its first `page` pages, cut to the last; the Storefront API has no offset. */
export async function fetchCollectionPage({
  handle,
  locale,
  page,
  statePromise,
}: {
  handle: string;
  locale: CommerceLocale;
  page: number;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch, filters, sort } = await statePromise;
  const { facets, pageInfo, products, total } = await fetchCollectionProducts({
    collection: handle,
    filters,
    limit: Math.min(page, COLLECTION_MAX_PAGES) * PRODUCTS_PER_PAGE,
    locale,
    sortKey: sort,
  });
  // A page past the last one, or past what a request reaches, shows the last page it can, numbered as such.
  const shown = Math.min(
    page,
    COLLECTION_MAX_PAGES,
    Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE)),
  );
  return {
    dataSearch,
    facets,
    page: shown,
    pageInfo,
    products: products.slice((shown - 1) * PRODUCTS_PER_PAGE),
    source: { collection: handle, type: "collection" },
    total,
  };
}
