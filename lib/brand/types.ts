import type { Image } from "@/lib/media/types";

/** Brand assets from Shopify's Settings → Brand. */
export interface ShopBrand {
  logo: Image | null;
}
