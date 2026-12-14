import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";

import type { Locale } from "./types";

const { country, language } = shopConfig.localization;

/** The `app/[locale]` segment `proxy.ts` rewrites every clean URL to: `language-COUNTRY` of the one market served. */
export const defaultLocale: Locale = `${language.toLowerCase()}-${country}`;
export const locales: readonly Locale[] = [defaultLocale];

export function isEnabledLocale(value: unknown): value is Locale {
  return value === defaultLocale;
}

/** Shopify's `@inContext` country and language; currency always comes from Shopify. */
export function getCommerceLocale(): CommerceLocale {
  return { country, language };
}
