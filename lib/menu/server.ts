import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import { getCollection } from "@/lib/collections/server";
import type { CommerceLocale } from "@/lib/config/types";
import type { Image } from "@/lib/media/types";
import { menuCollectionHandles, withMenuCollectionImages } from "@/lib/menu";
import type { MegaMenu, MenuItem } from "@/lib/menu/types";
import { fetchMenu } from "@/lib/shopify/operations/menu/server";
import { fetchMegaMenus } from "@/lib/shopify/operations/sections/server";

export async function getMenu(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<MenuItem[] | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(CACHE_TAGS.menus);

  const items = await fetchMenu(params);
  if (!items) return null;
  return withMenuCollectionImages(items, await getLinkedCollectionImages(items, params.locale));
}

// Plain-URL collection links carry no resource; cached collection reads supply the image and its tags.
async function getLinkedCollectionImages(
  items: MenuItem[],
  locale: CommerceLocale,
): Promise<Map<string, Image>> {
  const entries = await Promise.all(
    menuCollectionHandles(items).map(async (handle) => {
      const collection = await getCollection({ handle, locale }).catch(() => undefined);
      return collection?.image ? ([handle, collection.image] as const) : null;
    }),
  );
  return new Map(entries.filter((entry) => entry !== null));
}

/** Every corbel_mega_menu entry; the `metaobjects` webhook tag refreshes them on any Admin edit. */
export async function getMegaMenus(params: { locale: CommerceLocale }): Promise<MegaMenu[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects");
  return fetchMegaMenus(params);
}
