import type { ShopifyScriptsI18n, ShopifyScriptsShop } from "@shopify/hydrogen";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { isShopifyScriptsEnabled, shopConfig } from "@/lib/config";
import { getCommerceLocale } from "@/lib/i18n";

import { ShopifyScriptsTracker } from "./shopify-client";

export async function AnalyticsComponents() {
  const { country, language } = getCommerceLocale();
  const i18n: ShopifyScriptsI18n = { country, language };
  const shop: ShopifyScriptsShop = {
    myshopifyDomain: process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN as string,
    shopId: process.env.NEXT_PUBLIC_SHOPIFY_SHOP_ID as string,
    storefrontId: process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ID ?? "",
  };

  return (
    <>
      {shopConfig.analytics.vercel.isEnabled && <Analytics />}
      {shopConfig.analytics.speedInsights.isEnabled && <SpeedInsights />}
      {isShopifyScriptsEnabled && <ShopifyScriptsTracker i18n={i18n} shop={shop} />}
    </>
  );
}
