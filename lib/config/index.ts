import type { ShopConfig } from "./types";

const defaultUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const shopConfig = {
  agent: {
    isEnabled: false,
  },
  analytics: {
    shopify: {
      consent: {
        isEnabled: true,
        mode: "default-banner",
      },
      isEnabled: true,
    },
    speedInsights: {
      isEnabled: false,
    },
    vercel: {
      isEnabled: false,
    },
  },
  auth: {
    isEnabled: false,
  },
  blog: {
    /** Liquid main-blog's enable_tag_filter: the pill row of every tag above the journal grid. */
    tagFilter: {
      isEnabled: false,
    },
  },
  botid: {
    checkLevel: "basic",
    isEnabled: false,
  },
  bottomNav: {
    hideOnScroll: true,
    isEnabled: true,
  },
  cart: {
    /** Match the store's free shipping rate in Shopify; carts in another currency show no bar. */
    freeShipping: {
      amount: 500,
      currencyCode: "USD",
      isEnabled: false,
    },
    giftWrap: {
      isEnabled: true,
    },
    note: {
      isEnabled: true,
    },
  },
  collections: {
    defaultSortBy: {} as ShopConfig["collections"]["defaultSortBy"],
    hiddenHandles: [] as string[],
    loadMoreHandles: [] as string[],
  },
  footer: {
    colorScheme: "scheme-4",
    menuHandle: process.env.SHOPIFY_FOOTER_MENU_HANDLE || "footer",
    settingsHandle: process.env.SHOPIFY_FOOTER_SETTINGS_HANDLE || "footer",
  },
  header: {
    colorScheme: "scheme-1",
    menuHandle: process.env.SHOPIFY_MAIN_MENU_HANDLE || "main-menu",
  },
  localization: {
    country: "US",
    language: "EN",
    locale: "en-US" as const,
  },
  pdp: {
    buyItNow: {
      isEnabled: true,
    },
    complementaryProducts: {
      isEnabled: true,
    },
    fbt: {
      autoSelect: true,
      fallbackToRelated: true,
      heading: "Frequently bought together",
      isEnabled: true,
      productsCount: 3,
    },
    quantityPicker: {
      isEnabled: true,
    },
    recentlyViewed: {
      isEnabled: true,
    },
    relatedProducts: {
      isEnabled: true,
    },
    stockCounter: {
      isEnabled: true,
      threshold: 5,
    },
    storyHandle: "pdp-story",
    // Mirror Shopify Settings > Taxes "Include sales tax in product price"; off means prices exclude tax.
    taxesIncluded: false,
  },
  redirects: {
    shopifyNotFound: {
      isEnabled: false,
    },
  },
  search: {
    isEnabled: true,
    popularTerms: ["Sofas", "Lighting", "Ceramics", "Linens", "New arrivals", "Sale"],
  },
  shopify: {
    events: {
      isEnabled: false,
    },
    // Needs SHOPIFY_WEBHOOK_SECRET and product, collection and metaobject webhook subscriptions.
    webhooks: {
      isEnabled: true,
    },
    webmcp: {
      isEnabled: false,
    },
  },
  site: {
    description: "Furniture and home objects in solid oak, tanned leather, and Belgian linen.",
    name: "Corbel",
    socialLinks: [
      { platform: "instagram", url: "https://www.instagram.com/" },
      { platform: "pinterest", url: "https://www.pinterest.com/" },
      { platform: "tiktok", url: "https://www.tiktok.com/" },
      { platform: "facebook", url: "https://www.facebook.com/" },
      { platform: "x", url: "https://x.com/" },
      { platform: "youtube", url: "https://www.youtube.com/" },
    ],
    url: defaultUrl,
  },
  theme: {
    darkModeToggle: true,
    preset: "corbel",
    saleBadge: "percentage",
  },
} satisfies ShopConfig;

export const isShopifyScriptsEnabled =
  shopConfig.analytics.shopify.isEnabled ||
  shopConfig.analytics.shopify.consent.isEnabled ||
  shopConfig.shopify.webmcp.isEnabled;
