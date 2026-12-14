import type { PredictiveSearchData } from "@shopify/hydrogen";

import type {
  PREDICTIVE_SEARCH_ARTICLE_FRAGMENT,
  PREDICTIVE_SEARCH_PRODUCT_FRAGMENT,
  PREDICTIVE_SEARCH_QUERY_FRAGMENT,
} from "@/lib/shopify/fragments/search";
import type { ResultOf } from "@/lib/shopify/types";

type HydrogenItems = PredictiveSearchData["items"];

/** Predictive search items: Hydrogen's built-in fields plus the fields this app's fragments add. */
export interface ShopifyPredictiveSearchItems {
  articles: (HydrogenItems["articles"][number] &
    ResultOf<typeof PREDICTIVE_SEARCH_ARTICLE_FRAGMENT>)[];
  collections: HydrogenItems["collections"];
  pages: HydrogenItems["pages"];
  products: (HydrogenItems["products"][number] &
    ResultOf<typeof PREDICTIVE_SEARCH_PRODUCT_FRAGMENT>)[];
  queries: (HydrogenItems["queries"][number] & ResultOf<typeof PREDICTIVE_SEARCH_QUERY_FRAGMENT>)[];
}

export interface ShopifyPredictiveSearchData extends PredictiveSearchData {
  items: Omit<HydrogenItems, keyof ShopifyPredictiveSearchItems> & ShopifyPredictiveSearchItems;
}
