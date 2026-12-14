import type { ConsentConfig, ShopifyLocale } from "@shopify/hydrogen";
import type { initBotId } from "botid/client/core";
import type { NextConfig } from "next";

import type { SortValue } from "@/lib/collections/types";
import type { ColorScheme } from "@/lib/sections/types";

export type CommerceLocale = ShopifyLocale;

export type SocialPlatform =
  | "facebook"
  | "github"
  | "instagram"
  | "linkedin"
  | "pinterest"
  | "tiktok"
  | "x"
  | "youtube";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface NextConfigContext {
  defaultConfig: NextConfig;
}

export type NextConfigFactory = (
  phase: string,
  context: NextConfigContext,
) => NextConfig | Promise<NextConfig>;

export type NextConfigInput = NextConfig | NextConfigFactory;

export type NextConfigPlugin = (config: NextConfig) => NextConfigInput | Promise<NextConfigInput>;

export interface ShopConfig {
  agent: {
    isEnabled: boolean;
  };
  analytics: {
    shopify: {
      consent: {
        isEnabled: boolean;
        mode: NonNullable<ConsentConfig["mode"]>;
      };
      isEnabled: boolean;
    };
    speedInsights: {
      isEnabled: boolean;
    };
    vercel: {
      isEnabled: boolean;
    };
  };
  auth: {
    isEnabled: boolean;
  };
  blog: {
    tagFilter: {
      isEnabled: boolean;
    };
  };
  botid: {
    checkLevel: NonNullable<
      NonNullable<
        Parameters<typeof initBotId>[0]["protect"][number]["advancedOptions"]
      >["checkLevel"]
    >;
    isEnabled: boolean;
  };
  /** The mobile tab bar (768px and below): Home, Search, Cart, and Account when sign-in is on. */
  bottomNav: {
    hideOnScroll: boolean;
    isEnabled: boolean;
  };
  cart: {
    freeShipping: {
      amount: number;
      currencyCode: string;
      isEnabled: boolean;
    };
    giftWrap: {
      isEnabled: boolean;
    };
    note: {
      isEnabled: boolean;
    };
  };
  collections: {
    /** Each collection's admin sort order, which the Storefront API does not expose; it names the menu's own-order option ("Featured" when unlisted). */
    defaultSortBy: Partial<Record<string, SortValue>>;
    /** Collections left off /collections, for internal ones. */
    hiddenHandles: string[];
    /** Collections that load more as they scroll; the rest page by number, as every Liquid collection template does. */
    loadMoreHandles: readonly string[];
  };
  footer: {
    /** Section scheme from app/corbel-theme.css; the mobile tab-bar spacer below the footer uses it too. */
    colorScheme: ColorScheme;
    /** Shopify menu the footer columns come from (`SHOPIFY_FOOTER_MENU_HANDLE`, default `footer`). */
    menuHandle: string;
    /** corbel_footer metaobject entry with the footer copy (`SHOPIFY_FOOTER_SETTINGS_HANDLE`, default `footer`). */
    settingsHandle: string;
  };
  header: {
    /** Section scheme of the header bar; its dropdown, mega and market panels keep it when a hero turns the bar transparent. */
    colorScheme: ColorScheme;
    /** Shopify menu the header navigation comes from (`SHOPIFY_MAIN_MENU_HANDLE`, default `main-menu`). */
    menuHandle: string;
  };
  localization: CommerceLocale & {
    locale: string;
  };
  pdp: {
    buyItNow: {
      isEnabled: boolean;
    };
    complementaryProducts: {
      isEnabled: boolean;
    };
    /** "Frequently bought together": the custom.fbt_products list, else complementary, else (optionally) related recommendations. */
    fbt: {
      /** Companions for sale start checked. */
      autoSelect: boolean;
      fallbackToRelated: boolean;
      heading: string;
      isEnabled: boolean;
      productsCount: number;
    };
    quantityPicker: {
      isEnabled: boolean;
    };
    recentlyViewed: {
      isEnabled: boolean;
    };
    relatedProducts: {
      isEnabled: boolean;
    };
    /** "Only N left" under the buy buttons; needs the unauthenticated_read_product_inventory scope. */
    stockCounter: {
      isEnabled: boolean;
      threshold: number;
    };
    /** Handle of the corbel_pdp_story entry shown below every product; null hides the band. */
    storyHandle: string | null;
    /** Mirror of Shopify Settings > Taxes "All prices include tax", which the Storefront API does not expose; words the note under the price. */
    taxesIncluded: boolean;
  };
  redirects: {
    shopifyNotFound: {
      isEnabled: boolean;
    };
  };
  search: {
    isEnabled: boolean;
    /** Chips under an empty search ("Try searching for"), a search with no term, and (the first four) the empty search panel; an empty list hides them. */
    popularTerms: ReadonlyArray<string>;
  };
  shopify: {
    events: {
      isEnabled: boolean;
    };
    webhooks: {
      isEnabled: boolean;
    };
    webmcp: {
      isEnabled: boolean;
    };
  };
  site: {
    description: string;
    name: string;
    /** Footer icons, in display order; an empty list hides the row. */
    socialLinks: ReadonlyArray<SocialLink>;
    url: string;
  };
  theme: {
    /** Header and menu-drawer light/dark switch; without it the page still follows the system preference. */
    darkModeToggle: boolean;
    preset: ThemePreset;
    /** Card sale badge: the saving ("-25%") or the word "Sale"; the Liquid presets Bisque and Savile use the word. */
    saleBadge: "percentage" | "text";
  };
}

/** Visual preset from the Corbel Liquid theme: colours, fonts and button style (app/presets.css). */
export type ThemePreset = "bisque" | "corbel" | "neroli" | "savile";
