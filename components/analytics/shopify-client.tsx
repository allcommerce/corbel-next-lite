"use client";

import {
  getShopifyScriptTags,
  initializeShopifyScripts,
  type ShopifyScriptsI18n,
  type ShopifyScriptsShop,
} from "@shopify/hydrogen";
import { useCartAnalytics } from "@shopify/hydrogen/react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useSyncExternalStore } from "react";

import { PageViewedTracker } from "@/components/analytics/trackers";
import {
  injectShopifyScripts,
  runAfterLoadIdle,
  splitDeferredShopifyScripts,
} from "@/lib/analytics/client";
import { shopConfig } from "@/lib/config";
import { SHOPIFY_ROUTE_TEMPLATES } from "@/lib/shopify/routing";

interface ShopifyScriptsTrackerProps {
  i18n: ShopifyScriptsI18n;
  shop: ShopifyScriptsShop;
}

const subscribeNoop = () => () => {};

// Trackers must mount after hydration so the analytics bus script has run.
function AnalyticsReady({ children }: { children: ReactNode }) {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  return isHydrated ? children : null;
}

function CartAnalyticsTracker() {
  useCartAnalytics();
  return null;
}

export function ShopifyScriptsTracker({ i18n, shop }: ShopifyScriptsTrackerProps) {
  const router = useRouter();
  const consent = { mode: shopConfig.analytics.shopify.consent.mode };
  const { deferred, eager } = splitDeferredShopifyScripts(
    getShopifyScriptTags({
      analytics: { channel: "headless" },
      consent,
      i18n,
      shop,
      shopifyAnalytics: shopConfig.analytics.shopify.isEnabled,
    }).tags,
  );

  useEffect(() => {
    void initializeShopifyScripts({
      consent,
      navigate: (url) => router.push(url),
      routes: SHOPIFY_ROUTE_TEMPLATES,
      webMcp: shopConfig.shopify.webmcp.isEnabled,
    });
    return runAfterLoadIdle(window, () => injectShopifyScripts(document, deferred));
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- started once per page load.
  }, []);

  return (
    <>
      {/* Shopify's hosted privacy banner still reads the Liquid token fallback in headless stores. */}
      <script id="shopify-features" type="application/json">
        {JSON.stringify({
          accessToken: process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN,
        })}
      </script>
      {eager.map((tag) => {
        if (tag.tagName === "link") {
          const { crossorigin, ...attributes } = tag.attributes;
          return <link key={attributes.href} {...attributes} crossOrigin={crossorigin} />;
        }
        const { crossorigin, ...attributes } = tag.attributes ?? {};
        return (
          <script
            key={attributes.id}
            {...attributes}
            crossOrigin={crossorigin}
            // oxlint-disable-next-line react/no-danger -- Hydrogen's own bootstrap and analytics bus scripts.
            dangerouslySetInnerHTML={tag.innerHTML ? { __html: tag.innerHTML } : undefined}
          />
        );
      })}
      <AnalyticsReady>
        <PageViewedTracker />
        <CartAnalyticsTracker />
      </AnalyticsReady>
    </>
  );
}
