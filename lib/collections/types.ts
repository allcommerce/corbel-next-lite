import type { ProductFilter } from "@shopify/hydrogen";

import type { SORT_VALUES } from "@/lib/collections";
import type { Facets } from "@/lib/filters/types";
import type { Image } from "@/lib/media/types";
import type { ProductPage } from "@/lib/product/types";
import type { SEO } from "@/lib/seo/types";

export interface BrowseState {
  dataSearch: string;
  filters: ProductFilter[];
  sort?: string;
}

// Collection products, the whole catalog and the search index paginate with different Storefront cursors.
export type BrowseSource =
  | { collection: string; type: "collection" }
  | { type: "products" }
  | { query?: string; type: "search" };

export interface BrowseResults extends ProductPage {
  dataSearch: string;
  facets: Facets;
  source: BrowseSource;
  total?: number;
  /** The numbered page these results are, on a collection paged by number; absent where the grid loads more. */
  page?: number;
}

export interface Collection {
  description: string;
  handle: string;
  id?: string;
  image?: Image | null;
  path: string;
  seo: SEO;
  title: string;
  updatedAt?: string;
}

export interface CollectionWithThumbnail extends Collection {
  /** Null past 250 products when Shopify returns no availability facet to count from. */
  productsCount: number | null;
  thumbnail: Image | null;
  thumbnailProductId: string | null;
}

export type SortValue = (typeof SORT_VALUES)[number];
