import { CACHE_TAGS } from "@/lib/cache-tags";
import { shopConfig } from "@/lib/config";
import type { SectionPage } from "@/lib/sections/types";

/**
 * Cache tags for the products and collections a section page embeds (hotspot products, collection tiles),
 * so the Shopify product and collection webhooks refresh the page when their price, title or image changes.
 */
export function getSectionCommerceTags(page: SectionPage): string[] {
  const tags = new Set<string>();
  for (const section of page.sections) {
    if (section.type === "hotspot") {
      for (const hotspot of section.hotspots)
        tags.add(CACHE_TAGS.productHandle(hotspot.product.handle));
    }
    if (section.type === "collection-grid") {
      for (const collection of section.collections)
        tags.add(CACHE_TAGS.collectionHandle(collection.handle));
    }
  }
  return [...tags].sort();
}

const PRODUCT_PLURALS = new Intl.PluralRules(shopConfig.localization.locale);

/** "1 product" / "12 products", the count line on a collection tile. */
export function productCountLabel(count: number): string {
  return `${count} ${PRODUCT_PLURALS.select(count) === "one" ? "product" : "products"}`;
}

/** The rotator's visible message: an index left from a longer list (after revalidation) wraps instead of blanking the bar. */
export function activeMessageIndex(index: number, length: number): number {
  return length > 0 ? index % length : 0;
}

export type AnnouncementControl = "close" | "next" | "pause" | "previous" | "spacer";

/** Controls on each side of the message, as the Liquid bar lays them out; a spacer mirrors close so a lone message stays centred. */
export function announcementControlSlots(messageCount: number): {
  end: AnnouncementControl[];
  start: AnnouncementControl[];
} {
  if (messageCount > 1) return { end: ["next", "close"], start: ["pause", "previous"] };
  return { end: ["close"], start: ["spacer"] };
}

/** A hotspot card opens toward the start when its marker sits past the middle of the image as shown, so it stays inside the frame. */
export function hotspotCardOpensStart(x: number): boolean {
  return x > 50;
}

/**
 * Whether the room scroller's tiles overflow it at 768px and below, where they are 280px (75vw on phones):
 * three always do, one never does, and two depend on the viewport, so `null`.
 */
export function collectionScrollerOverflows(count: number): boolean | null {
  if (count >= 3) return true;
  if (count <= 1) return false;
  return null;
}

export interface HotspotCrop {
  /** The phone crop's horizontal `object-position`, 0–100. */
  objectX: number;
  /** Width over height of the phone crop. */
  ratio: number;
  /** Each marker's horizontal position inside the crop, 0–100. */
  xs: number[];
}

// Liquid keeps about 3% of the image beside the outermost markers and never crops narrower than 4:5.
const HOTSPOT_CROP_MARGIN = 0.0315;
const HOTSPOT_CROP_MIN_RATIO = 0.8;

/**
 * The narrowest slice of a landscape image that still holds every marker, which Liquid shows on phones
 * instead of shrinking the whole photo; `null` when no slice is narrower than the photo.
 */
export function getHotspotCrop(imageRatio: number, xs: number[]): HotspotCrop | null {
  if (xs.length === 0 || !(imageRatio > 0)) return null;
  const min = Math.min(...xs) / 100;
  const max = Math.max(...xs) / 100;
  const width = Math.min(
    1,
    Math.max(max - min + 2 * HOTSPOT_CROP_MARGIN, HOTSPOT_CROP_MIN_RATIO / imageRatio),
  );
  if (width >= 1) return null;
  const left = Math.min(Math.max(min - (width - (max - min)) / 2, 0), 1 - width);
  return {
    objectX: (left / (1 - width)) * 100,
    ratio: imageRatio * width,
    xs: xs.map((x) => ((x / 100 - left) / width) * 100),
  };
}
