import type { Image } from "@/lib/media/types";
import type { MegaMenu, MegaMenuColumn, MenuItem } from "@/lib/menu/types";

function descendants(item: MenuItem): MenuItem[] {
  return item.items.flatMap((child) => [child, ...descendants(child)]);
}

/** The collection a plain link points at, so its image can be looked up; null for anything else, `/collections/all` included. */
export function menuCollectionHandle(url: string): string | null {
  const match = /^\/collections\/([^/?#]+)$/.exec(url);
  if (!match || match[1] === "all") return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/** Handles of collections linked by URL whose items carry no image of their own. */
export function menuCollectionHandles(items: MenuItem[]): string[] {
  const handles = items
    .flatMap((item) => [item, ...descendants(item)])
    .filter((item) => !item.image)
    .map((item) => menuCollectionHandle(item.url))
    .filter((handle): handle is string => handle !== null);
  return [...new Set(handles)];
}

/** Gives URL-linked collection items their collection's image; a linked resource's own image wins. */
export function withMenuCollectionImages(
  items: MenuItem[],
  images: ReadonlyMap<string, Image>,
): MenuItem[] {
  return items.map((item) => {
    const handle = item.image ? null : menuCollectionHandle(item.url);
    return {
      ...item,
      image: item.image ?? (handle ? (images.get(handle) ?? null) : null),
      items: withMenuCollectionImages(item.items, images),
    };
  });
}

/** Label of a branch's landing link; a branch already named Shop gets "Shop all", not "Shop all Shop". */
export function shopAllLabel(title: string): string {
  return /^shop\b/i.test(title.trim()) ? "Shop all" : `Shop all ${title}`;
}

/** A menu as a category tree: collection links only, keeping a branch while any link below it is one. */
export function toCategoryTree(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) => {
    const children = toCategoryTree(item.items);
    return isCollectionsUrl(item.url) || children.length > 0 ? [{ ...item, items: children }] : [];
  });
}

function isCollectionsUrl(url: string): boolean {
  return /^\/collections(?:[/?#]|$)/.test(url);
}

export function menuBranchContains(item: MenuItem, path: string): boolean {
  return item.url === path || item.items.some((child) => menuBranchContains(child, path));
}

export const MEGA_COLUMN_PRODUCT_LIMIT = 5;

/** The mega menu entry whose trigger names this item, compared without case or outer spaces. */
export function findMegaMenu(item: MenuItem, megaMenus: MegaMenu[]): MegaMenu | null {
  const title = item.title.trim().toLowerCase();
  return megaMenus.find((entry) => entry.trigger.trim().toLowerCase() === title) ?? null;
}

/** As in Liquid's header, only an item a mega menu entry names opens a full-width panel; any other branch is a dropdown. */
export function isMegaPanel(item: MenuItem, megaMenu: MegaMenu | null): boolean {
  return item.items.length > 0 && megaMenu !== null;
}

/** One column per second-level item; a childless collection link is filled with that collection's products. */
export function megaMenuColumns(item: MenuItem): MegaMenuColumn[] {
  return item.items.map((child) => {
    const isLeaf = child.items.length === 0;
    return {
      fillsWithCollections: isLeaf && isCollectionsUrl(child.url),
      item: child,
      links: child.items,
      productsFrom: isLeaf ? menuCollectionHandle(child.url) : null,
    };
  });
}

/** A product column's first `limit` products, gift cards left out, and whether the collection holds more. */
export function pickColumnProducts<T extends { isGiftCard: boolean }>(
  products: T[],
  limit: number,
): { hasMore: boolean; products: T[] } {
  const sellable = products.filter((product) => !product.isGiftCard);
  return { hasMore: sellable.length > limit, products: sellable.slice(0, Math.max(0, limit)) };
}

const MEGA_FALLBACK_LINK_LIMIT = 5;
const MEGA_FALLBACK_SHOP_SCAN = 8;

interface MegaFallbackParams {
  column: MenuItem;
  /** Handles of collections that hold at least one product. */
  populated: ReadonlySet<string>;
  shopCollections: { handle: string; path: string; title: string }[];
  siblings: MenuItem[];
}

/**
 * Links for a collection column with nothing of its own to list: its sibling collections that have
 * products, then the first eight shop collections by title that are neither siblings nor empty.
 */
export function megaFallbackLinks({
  column,
  populated,
  shopCollections,
  siblings,
}: MegaFallbackParams): { title: string; url: string }[] {
  const links: { title: string; url: string }[] = [];
  const siblingHandles = new Set<string>();
  for (const sibling of siblings) {
    const handle = menuCollectionHandle(sibling.url);
    if (!handle) continue;
    siblingHandles.add(handle);
    if (sibling.url !== column.url && populated.has(handle)) {
      links.push({ title: sibling.title, url: sibling.url });
    }
  }
  const scanned = [...shopCollections]
    .sort((a, b) => a.title.localeCompare(b.title))
    .slice(0, MEGA_FALLBACK_SHOP_SCAN);
  for (const collection of scanned) {
    if (siblingHandles.has(collection.handle) || !populated.has(collection.handle)) continue;
    links.push({ title: collection.title, url: collection.path });
  }
  return links.slice(0, MEGA_FALLBACK_LINK_LIMIT);
}

/**
 * What a click on a top-level link with a panel does: open the panel, or follow the link once the
 * panel was already open. A tap fires an emulated mouseenter that opens the panel just before the
 * click, so touch and pen read the state from the moment the press began.
 */
/** A menu URL with nowhere to go ("" or "#…"): its trigger only opens the panel. */
export function isPlaceholderMenuUrl(url: string): boolean {
  return url === "" || url.startsWith("#");
}

export function megaTriggerClickAction({
  isOpen,
  openAtPress,
  pointerType,
}: {
  isOpen: boolean;
  openAtPress: boolean;
  pointerType: string | null;
}): "navigate" | "open" {
  const wasOpen = pointerType === "touch" || pointerType === "pen" ? openAtPress : isOpen;
  return wasOpen ? "navigate" : "open";
}

/** The promo card (a link) needs an image or text; featured products alone render without it. */
export function hasMegaPromoCard(megaMenu: MegaMenu): boolean {
  return Boolean(megaMenu.image || megaMenu.heading || megaMenu.subheading || megaMenu.buttonLabel);
}

export function hasMegaPromo(megaMenu: MegaMenu): boolean {
  return Boolean(
    megaMenu.image ||
    megaMenu.heading ||
    megaMenu.subheading ||
    megaMenu.buttonLabel ||
    megaMenu.featuredCollection,
  );
}

/** CSS aspect-ratio of the promo image; `adapt` keeps the image's own shape when it is known. */
export function megaPromoAspectRatio(megaMenu: Pick<MegaMenu, "image" | "imageRatio">): string {
  const { image, imageRatio } = megaMenu;
  if (imageRatio === "portrait") return "3 / 4";
  if (imageRatio === "square") return "1 / 1";
  if (imageRatio === "wide" || imageRatio === "banner") return "16 / 9";
  if (imageRatio === "adapt" && image && image.width > 0 && image.height > 0) {
    return `${image.width} / ${image.height}`;
  }
  return "4 / 3";
}

export function pickFeaturedProducts<T extends { isGiftCard: boolean }>(
  products: T[],
  count: number,
): T[] {
  return products.filter((product) => !product.isGiftCard).slice(0, Math.max(0, count));
}

/** The branch's own page, unless it is a placeholder or a child already links to it. */
export function menuLandingUrl(item: MenuItem): string | null {
  if (item.url === "/" || item.url.startsWith("#")) return null;
  return descendants(item).some((entry) => entry.url === item.url) ? null : item.url;
}

/** Index a mega menu panel moves focus to; `current` is -1 when focus is outside its links. */
export function nextPanelIndex(
  key: "ArrowDown" | "ArrowUp" | "End" | "Home",
  current: number,
  count: number,
): number {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (current === -1) return key === "ArrowDown" ? 0 : count - 1;
  return (current + (key === "ArrowDown" ? 1 : -1) + count) % count;
}

/** The drawer link a branch's landing page gets, as in the Liquid drawer: "Shop all" for a collection, else "View all". */
export function menuLandingLabel(url: string): string {
  return /^\/collections(\/|$)/.test(url) ? "Shop all" : "View all";
}

/** Index Tab wraps to inside a drawer, null to let it move on; `current` is -1 while the drawer itself has focus. */
export function wrapTabIndex(current: number, count: number, backwards: boolean): number | null {
  if (count === 0) return null;
  if (backwards) return current <= 0 ? count - 1 : null;
  return current === count - 1 ? 0 : null;
}
