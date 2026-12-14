import { cacheLife, cacheTag } from "next/cache";

import type { ShopBrand } from "@/lib/brand/types";
import type { CommerceLocale } from "@/lib/config/types";
import { fetchShopBrand } from "@/lib/shopify/operations/brand/server";

/** Shopify sends no webhook for brand edits; refresh with POST /api/revalidate?tag=brand. */
export async function getShopBrand(params: { locale?: CommerceLocale } = {}): Promise<ShopBrand> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("brand");
  return fetchShopBrand(params);
}
