import type { Metadata } from "next";

import { CollectionDetailPage } from "@/components/collections/collection-page";
import { ALL_PRODUCTS_DEFAULT_SORT, SEARCH_SORT_EXCLUDE } from "@/lib/collections";
import {
  ALL_PRODUCTS_HANDLE,
  fetchAllProductsResults,
  getAllProductsCollection,
  getAllProductsMetadata,
  getAllProductsResults,
  readBrowseState,
} from "@/lib/collections/server";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { fetchSearchResults } from "@/lib/search/server";

export async function generateMetadata(): Promise<Metadata> {
  return getAllProductsMetadata();
}

export default async function AllProductsPage({
  searchParams,
}: PageProps<"/[locale]/collections/all">) {
  // Keep searchParams unawaited so the collection header stays in the static shell.
  const statePromise = readBrowseState(searchParams);
  const locale = await getRouteCommerceLocale();
  return (
    <CollectionDetailPage
      collection={await getAllProductsCollection()}
      handle={ALL_PRODUCTS_HANDLE}
      filteredSortExclude={SEARCH_SORT_EXCLUDE}
      resultsPromise={statePromise.then(({ dataSearch, filters }) => {
        if (filters.length > 0) return fetchSearchResults({ locale, statePromise });
        return dataSearch
          ? fetchAllProductsResults({ locale, statePromise })
          : getAllProductsResults({ locale });
      })}
      defaultSort={ALL_PRODUCTS_DEFAULT_SORT}
      statePromise={statePromise}
    />
  );
}
