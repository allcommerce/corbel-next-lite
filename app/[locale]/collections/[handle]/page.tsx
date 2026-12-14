import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  CollectionDetailPage,
  CollectionDetailSkeleton,
} from "@/components/collections/collection-page";
import { collectionDefaultSort, isPaginatedCollection } from "@/lib/collections";
import {
  fetchCollectionPage,
  fetchCollectionResults,
  getCollection,
  getCollectionMetadata,
  getCollectionResults,
  getCollections,
  readBrowseState,
} from "@/lib/collections/server";
import type { BrowseResults, BrowseState } from "@/lib/collections/types";
import type { CommerceLocale } from "@/lib/config/types";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { toSearchPage } from "@/lib/search";
import { PLACEHOLDER_HANDLE } from "@/lib/static-params";

// One handle, as on the product page, so build work does not grow with the catalog; other collections render on first request.
export async function generateStaticParams() {
  try {
    const collections = await getCollections({ limit: 1, locale: await getRouteCommerceLocale() });
    const first = collections[0];
    return [{ handle: first ? first.handle : PLACEHOLDER_HANDLE }];
  } catch {
    return [{ handle: PLACEHOLDER_HANDLE }];
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/collections/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  if (handle === PLACEHOLDER_HANDLE) notFound();
  return getCollectionMetadata(handle, await getRouteCommerceLocale());
}

export default function CollectionPage({
  params,
  searchParams,
}: PageProps<"/[locale]/collections/[handle]">) {
  return (
    <Suspense fallback={<CollectionDetailSkeleton />}>
      <CollectionPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionPageContent({
  params,
  searchParams,
}: PageProps<"/[locale]/collections/[handle]">) {
  const [{ handle }, locale] = await Promise.all([params, getRouteCommerceLocale()]);
  if (handle === PLACEHOLDER_HANDLE) notFound();
  const collection = await getCollection({ handle, locale });
  if (!collection) notFound();

  // Keep searchParams unawaited so the collection header stays in the static shell.
  const statePromise = readBrowseState(searchParams);
  const defaultSort = collectionDefaultSort(handle);
  return (
    <CollectionDetailPage
      collection={collection}
      handle={handle}
      manualSortLabel={defaultSort.label}
      resultsPromise={collectionResults({ handle, locale, searchParams, statePromise })}
      sortExclude={defaultSort.sortExclude}
      statePromise={statePromise}
    />
  );
}

// A numbered collection's first page is the cached default view; later pages read live.
async function collectionResults({
  handle,
  locale,
  searchParams,
  statePromise,
}: {
  handle: string;
  locale: CommerceLocale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  statePromise: Promise<BrowseState>;
}): Promise<BrowseResults> {
  const { dataSearch } = await statePromise;
  if (!isPaginatedCollection(handle)) {
    return dataSearch
      ? fetchCollectionResults({ handle, locale, statePromise })
      : getCollectionResults({ handle, locale });
  }
  const pageParam = (await searchParams).page;
  const page = toSearchPage(Array.isArray(pageParam) ? pageParam[0] : pageParam);
  if (page > 1) return fetchCollectionPage({ handle, locale, page, statePromise });
  const first = dataSearch
    ? await fetchCollectionResults({ handle, locale, statePromise })
    : await getCollectionResults({ handle, locale });
  // Numbered pages reach 250 products a request; past that (no count) loading more keeps every product reachable.
  return first.total === undefined ? first : { ...first, page: 1 };
}
