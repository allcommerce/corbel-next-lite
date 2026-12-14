import type { Image } from "@/lib/media/types";
import type { MenuItem } from "@/lib/menu/types";
import type { ShopifyMenuItem } from "@/lib/shopify/transforms/menu/types";

export function toStorefrontUrl(url: string | null | undefined, internalHosts: string[]): string {
  if (!url) return "/";
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!internalHosts.includes(parsed.hostname)) return url;
  const path = parsed.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2,4})?(?=\/|$)/i, "") || "/";
  return `${path}${parsed.search}${parsed.hash}`;
}

function collectionImage(item: ShopifyMenuItem): Image | null {
  const resource = item.resource;
  if (resource?.__typename !== "Collection" || !resource.image) return null;
  const { altText, height, url, width } = resource.image;
  return { altText: altText ?? item.title, height: height ?? 0, url, width: width ?? 0 };
}

export function transformMenuItems(items: ShopifyMenuItem[], internalHosts: string[]): MenuItem[] {
  return items.map((item) => ({
    id: item.id,
    image: collectionImage(item),
    items: transformMenuItems(item.items ?? [], internalHosts),
    title: item.title,
    url: toStorefrontUrl(item.url, internalHosts),
  }));
}
