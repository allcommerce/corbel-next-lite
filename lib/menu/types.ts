import type { Image } from "@/lib/media/types";

export interface MenuItem {
  id: string;
  /** The linked collection's image; null for any other resource or a plain URL. */
  image: Image | null;
  items: MenuItem[];
  title: string;
  url: string;
}

export type MegaMenuImageRatio = "adapt" | "banner" | "landscape" | "portrait" | "square" | "wide";

/** Promo and featured products of the main-menu item whose title matches `trigger`. */
export interface MegaMenu {
  buttonLabel: string;
  featuredCollection: string | null;
  featuredCount: number;
  heading: string;
  image: Image | null;
  imageRatio: MegaMenuImageRatio;
  link: string | null;
  showThumbnails: boolean;
  subheading: string;
  trigger: string;
}

/** A mega panel column: a second-level item, its own links, or the collection whose products fill it. */
export interface MegaMenuColumn {
  /** A childless `/collections` link: lists other collections when it has no products of its own. */
  fillsWithCollections: boolean;
  item: MenuItem;
  links: MenuItem[];
  productsFrom: string | null;
}
