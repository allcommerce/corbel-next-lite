import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import type { CommerceLocale } from "@/lib/config/types";
import type { FooterSettings } from "@/lib/footer/types";
import { fetchFooterSettings } from "@/lib/shopify/operations/sections/server";

/** Footer copy from the corbel_footer entry with this handle, or null when the store has none. */
export async function getFooterSettings(params: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<FooterSettings | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.metaobjects);
  return fetchFooterSettings(params).catch(() => null);
}

// A prerendered shell may not read the clock; a cached read may, and refreshes daily.
export async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getUTCFullYear();
}
