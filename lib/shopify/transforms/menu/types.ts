import type { MENU_ITEM_FIELDS_FRAGMENT } from "@/lib/shopify/fragments/menu";
import type { ResultOf } from "@/lib/shopify/types";

export type ShopifyMenuItem = ResultOf<typeof MENU_ITEM_FIELDS_FRAGMENT> & {
  items?: ShopifyMenuItem[];
};
