import type { ProductRecommendationIntent } from "@shopify/hydrogen/storefront-api-types";
import { cacheLife, cacheTag } from "next/cache";

import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { pickFbtCompanions } from "@/lib/product";
import type {
  FbtCompanions,
  FbtProduct,
  ProductCard,
  ProductDetails,
  ProductPage,
  ProductStory,
} from "@/lib/product/types";
import { getNumericShopifyId } from "@/lib/shopify/id/server";
import {
  fetchFbtProducts,
  fetchFbtRecommendations,
  fetchProduct,
  fetchProductRecommendations,
  fetchSearchIndexProducts,
  fetchVariantStock,
} from "@/lib/shopify/operations/products/server";
import type { SearchIndexProductsParams } from "@/lib/shopify/operations/products/types";
import { fetchProductStory } from "@/lib/shopify/operations/sections/server";

// Only valid inside a cache directive scope.
export function tagProducts(products: Array<{ id: string }>): void {
  for (const product of products) {
    const numericId = getNumericShopifyId(product.id);
    if (numericId) cacheTag(`product-${numericId}`);
  }
}

export async function getProduct(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<ProductDetails | undefined> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("products", `product-${params.handle}`);

  const product = await fetchProduct(params);
  if (product) tagProducts([product]);
  return product;
}

// Orders change stock without a webhook to this cache, so counts refresh every few minutes.
export async function getVariantStock(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<Record<string, number>> {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag("products", `product-${params.handle}`);
  return fetchVariantStock(params);
}

// Cursor-paginated browse reads stay uncached in lib/collections/server.ts; this serves fixed grids only.
export async function getSearchIndexProducts(
  params: SearchIndexProductsParams,
): Promise<ProductPage> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("products", "products-index");

  const result = await fetchSearchIndexProducts(params);
  tagProducts(result.products);
  return result;
}

export async function getProductRecommendations(params: {
  handle: string;
  intent: ProductRecommendationIntent;
  locale: CommerceLocale;
}): Promise<ProductCard[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("products", `recommendations-${params.handle}`);

  const products = await fetchProductRecommendations(params);
  tagProducts(products);
  return products;
}

export async function getFbtProducts(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<FbtProduct[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("products", `product-${params.handle}`);

  const products = await fetchFbtProducts(params);
  tagProducts(products);
  return products;
}

export async function getFbtRecommendations(params: {
  handle: string;
  intent: ProductRecommendationIntent;
  locale: CommerceLocale;
}): Promise<FbtProduct[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("products", `recommendations-${params.handle}`);

  const products = await fetchFbtRecommendations(params);
  tagProducts(products);
  return products;
}

// Recommendations are read only when every earlier source came up empty.
export async function getFbtCompanions(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<FbtCompanions> {
  const { fallbackToRelated, productsCount } = shopConfig.pdp.fbt;
  const options = { fallbackToRelated, limit: productsCount, selfHandle: params.handle };
  const manual = await getFbtProducts(params);
  const fromManual = pickFbtCompanions({ manual }, options);
  if (fromManual.source) return fromManual;
  const complementary = await getFbtRecommendations({ ...params, intent: "COMPLEMENTARY" });
  const fromComplementary = pickFbtCompanions({ complementary, manual }, options);
  if (fromComplementary.source || !fallbackToRelated) return fromComplementary;
  const related = await getFbtRecommendations({ ...params, intent: "RELATED" });
  return pickFbtCompanions({ complementary, manual, related }, options);
}

/** The story band from the corbel_pdp_story entry with this handle, or null when the store has none. */
export async function getProductStory(params: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<ProductStory | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects", `metaobject-${params.handle}`);
  return fetchProductStory(params).catch(() => null);
}
