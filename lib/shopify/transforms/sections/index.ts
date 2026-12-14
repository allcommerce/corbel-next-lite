import { DEFAULT_COPYRIGHT } from "@/lib/footer";
import type { FooterSettings } from "@/lib/footer/types";
import { playableSources } from "@/lib/media";
import type { Image } from "@/lib/media/types";
import type { MegaMenu, MegaMenuImageRatio } from "@/lib/menu/types";
import type { ProductStory } from "@/lib/product/types";
import {
  type AgeVerifier,
  type AnnouncementBar,
  type AnnouncementMessage,
  BADGE_ICONS,
  type BadgeIconName,
  type BlogPostsSection,
  type CollageTile,
  type CollectionGridSection,
  type CollectionTile,
  COLOR_SCHEMES,
  type ColorScheme,
  type ContentPosition,
  type EditorialCollageSection,
  type FeaturedCollectionSection,
  type HeroSection,
  type HeroSlide,
  type HeroSlideMedia,
  type Hotspot,
  type HotspotSection,
  type ImageWithTextSection,
  type NewsletterPopup,
  type PageSection,
  type RichTextSection,
  type SectionButton,
  type SectionFrame,
  type SectionHeight,
  type SectionPage,
  type TextAlignment,
  type TrustItem,
  type TrustStripSection,
} from "@/lib/sections/types";

import type {
  ShopifyMetaobject,
  ShopifyMetaobjectField,
  ShopifySectionImage,
  ShopifySectionMediaReference,
  ShopifySectionPage,
} from "./types";

export const PAGE_METAOBJECT_TYPE = "corbel_page";
export const HERO_SECTION_TYPE = "corbel_section_hero";
export const HERO_SLIDE_TYPE = "corbel_hero_slide";
export const FEATURED_COLLECTION_SECTION_TYPE = "corbel_section_featured_collection";
export const IMAGE_WITH_TEXT_SECTION_TYPE = "corbel_section_image_with_text";
export const COLLECTION_GRID_SECTION_TYPE = "corbel_section_collection_grid";
export const EDITORIAL_COLLAGE_SECTION_TYPE = "corbel_section_editorial_collage";
export const COLLAGE_TILE_TYPE = "corbel_collage_tile";
export const TRUST_STRIP_SECTION_TYPE = "corbel_section_trust_strip";
export const TRUST_ITEM_TYPE = "corbel_trust_item";
export const RICH_TEXT_SECTION_TYPE = "corbel_section_rich_text";
export const BLOG_POSTS_SECTION_TYPE = "corbel_section_blog_posts";
export const HOTSPOT_SECTION_TYPE = "corbel_section_hotspot";
export const HOTSPOT_TYPE = "corbel_hotspot";

const POSITIONS: readonly ContentPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "center-left",
  "center-center",
  "center-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];
const ALIGNMENTS: readonly TextAlignment[] = ["left", "center", "right"];
const HEIGHTS: readonly SectionHeight[] = ["small", "medium", "large", "full"];

function isMetaobject<T extends object>(node: T): node is Extract<T, { type: string }> {
  return "type" in node && "fields" in node;
}

function isCollection<T extends object>(node: T): node is Extract<T, { __typename: "Collection" }> {
  return "__typename" in node && node.__typename === "Collection";
}

function referenceNodes(fields: Map<string, ShopifyMetaobjectField>, key: string) {
  const field = fields.get(key);
  return field && "references" in field ? (field.references?.nodes ?? []) : [];
}

function fieldMap(metaobject: {
  fields: ShopifyMetaobjectField[];
}): Map<string, ShopifyMetaobjectField> {
  return new Map(metaobject.fields.map((field) => [field.key, field]));
}

function text(fields: Map<string, ShopifyMetaobjectField>, key: string): string {
  return fields.get(key)?.value?.trim() ?? "";
}

function bool(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
  fallback: boolean,
): boolean {
  const value = fields.get(key)?.value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function int(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
  { fallback, max, min }: { fallback: number; max: number; min: number },
): number {
  const parsed = Number.parseInt(fields.get(key)?.value ?? "", 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function oneOf<T extends string>(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = fields.get(key)?.value as T | undefined;
  return value && allowed.includes(value) ? value : fallback;
}

function toImage(raw: ShopifySectionImage | null | undefined, fallbackAlt: string): Image | null {
  if (!raw?.url) return null;
  return {
    altText: raw.altText || fallbackAlt,
    height: raw.height ?? 0,
    url: raw.url,
    width: raw.width ?? 0,
  };
}

function mediaReference(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
): ShopifySectionMediaReference | null {
  return fields.get(key)?.reference ?? null;
}

function mediaImage(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
): ShopifySectionImage | null {
  const reference = mediaReference(fields, key);
  return reference?.__typename === "MediaImage" ? reference.image : null;
}

function mediaVideo(fields: Map<string, ShopifyMetaobjectField>, key: string) {
  const reference = mediaReference(fields, key);
  return reference?.__typename === "Video" && reference.sources.length ? reference : null;
}

function mediaProduct(fields: Map<string, ShopifyMetaobjectField>, key: string) {
  const reference = mediaReference(fields, key);
  return reference?.__typename === "Product" ? reference : null;
}

/** Accepts store-relative paths and absolute http(s) URLs; anything else is dropped. */
export function toHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\//i.test(href)) return href;
  return null;
}

function buttons(fields: Map<string, ShopifyMetaobjectField>): SectionButton[] {
  return [
    ["button_label", "button_link"],
    ["button_label_2", "button_link_2"],
  ].flatMap(([labelKey, linkKey]) => {
    const label = text(fields, labelKey);
    const href = toHref(text(fields, linkKey));
    return label && href ? [{ href, label }] : [];
  });
}

function slideMedia(fields: Map<string, ShopifyMetaobjectField>, alt: string): HeroSlideMedia {
  const video = mediaVideo(fields, "video");
  if (video) {
    return {
      poster: toImage(video.previewImage, alt),
      sources: playableSources(video.sources),
      type: "video",
    };
  }

  const externalUrl = toHref(text(fields, "video_external_url"));
  if (externalUrl) {
    return {
      poster: toImage(mediaImage(fields, "image"), alt),
      type: "external-video",
      url: externalUrl,
    };
  }

  const image = toImage(mediaImage(fields, "image"), alt);
  if (image) {
    return {
      image,
      mobileImage: toImage(mediaImage(fields, "image_mobile"), alt),
      type: "image",
    };
  }

  return { type: "none" };
}

function hexColor(value: string): string | null {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value.toLowerCase() : null;
}

export function toHeroSlide(metaobject: ShopifyMetaobject): HeroSlide | null {
  const fields = fieldMap(metaobject);
  const heading = text(fields, "heading");
  const media = slideMedia(fields, heading);
  const slide: HeroSlide = {
    alignment: oneOf(fields, "text_alignment", ALIGNMENTS, "left"),
    buttons: buttons(fields),
    eyebrow: text(fields, "eyebrow"),
    heading,
    id: metaobject.id,
    media,
    overlayColor: hexColor(text(fields, "overlay_color")),
    overlayOpacity: int(fields, "overlay_opacity", { fallback: 40, max: 100, min: 0 }),
    overlayStyle: oneOf(fields, "overlay_style", ["box", "scrim"] as const, "scrim"),
    position: oneOf(fields, "content_position", POSITIONS, "bottom-left"),
    text: text(fields, "text"),
  };

  // A slide with neither media nor words would render as an empty band.
  const isEmpty = media.type === "none" && !slide.heading && !slide.eyebrow && !slide.text;
  return isEmpty ? null : slide;
}

export function toHeroSection(metaobject: ShopifyMetaobject): HeroSection | null {
  const fields = fieldMap(metaobject);
  const slideNodes = referenceNodes(fields, "slides");
  const slides = slideNodes
    .filter(isMetaobject)
    .filter((node) => node.type === HERO_SLIDE_TYPE)
    .map(toHeroSlide)
    .filter((slide): slide is HeroSlide => slide !== null);

  if (slides.length === 0) return null;

  return {
    autoplay: bool(fields, "autoplay", true),
    autoplayInterval: int(fields, "autoplay_interval", { fallback: 6, max: 15, min: 3 }),
    height: oneOf(fields, "height", HEIGHTS, "medium"),
    id: metaobject.id,
    mobileHeight: oneOf(fields, "mobile_height", HEIGHTS, "small"),
    overlayHeader: bool(fields, "overlay_header", false),
    pauseOnHover: bool(fields, "pause_on_hover", true),
    scheme: oneOf<ColorScheme>(fields, "color_scheme", COLOR_SCHEMES, "scheme-1"),
    showArrows: bool(fields, "show_arrows", true),
    showPagination: bool(fields, "show_pagination", true),
    slides,
    transition: oneOf(fields, "transition", ["fade", "slide"] as const, "fade"),
    type: "hero",
  };
}

function sectionFrame(
  metaobject: ShopifyMetaobject,
  fields: Map<string, ShopifyMetaobjectField>,
): SectionFrame {
  return {
    eyebrow: text(fields, "eyebrow"),
    heading: text(fields, "heading"),
    headerAlignment: oneOf(fields, "header_alignment", ["center", "left"] as const, "center"),
    id: metaobject.id,
    paddingBottom: int(fields, "padding_bottom", { fallback: 80, max: 160, min: 0 }),
    paddingTop: int(fields, "padding_top", { fallback: 80, max: 160, min: 0 }),
    scheme: oneOf<ColorScheme>(fields, "color_scheme", COLOR_SCHEMES, "scheme-1"),
    subheading: text(fields, "subheading"),
  };
}

function button(
  fields: Map<string, ShopifyMetaobjectField>,
  labelKey: string,
  linkKey: string,
): SectionButton | null {
  const label = text(fields, labelKey);
  const href = toHref(text(fields, linkKey));
  return label && href ? { href, label } : null;
}

export function toFeaturedCollectionSection(
  metaobject: ShopifyMetaobject,
): FeaturedCollectionSection {
  const fields = fieldMap(metaobject);
  const collection = mediaReference(fields, "collection");
  return {
    ...sectionFrame(metaobject, fields),
    collectionHandle: collection?.__typename === "Collection" ? collection.handle : null,
    columnsDesktop: int(fields, "columns_desktop", { fallback: 4, max: 5, min: 2 }),
    layout: oneOf(fields, "layout", ["grid", "carousel"] as const, "grid"),
    productsCount: int(fields, "products_count", { fallback: 4, max: 12, min: 2 }),
    showVendor: bool(fields, "show_vendor", true),
    type: "featured-collection",
    viewAll: button(fields, "view_all_label", "view_all_link"),
  };
}

export function toImageWithTextSection(metaobject: ShopifyMetaobject): ImageWithTextSection | null {
  const fields = fieldMap(metaobject);
  const frame = sectionFrame(metaobject, fields);
  const image = toImage(mediaImage(fields, "image"), frame.heading);
  const body = text(fields, "text");
  if (!image && !frame.heading && !body) return null;
  return {
    ...frame,
    button: button(fields, "button_label", "button_link"),
    buttonStyle: oneOf(fields, "button_style", ["link", "outline"] as const, "outline"),
    image,
    imagePosition: oneOf(fields, "image_position", ["left", "right"] as const, "left"),
    imageRatio: oneOf(
      fields,
      "image_ratio",
      ["landscape", "portrait", "square"] as const,
      "landscape",
    ),
    imageWidth: oneOf(fields, "image_width", ["narrow", "equal", "wide"] as const, "equal"),
    text: body,
    type: "image-with-text",
  };
}

/** Liquid's products_count from up to 250 ids; past that the availability sum, which double-counts mixed stock. */
export function collectionProductsCount(products: {
  filters: { id: string; values: { count: number }[] }[];
  nodes: unknown[];
  pageInfo: { hasNextPage: boolean };
}): number | null {
  if (!products.pageInfo.hasNextPage) return products.nodes.length;
  const availability = products.filters.find((filter) => filter.id === "filter.v.availability");
  return availability ? availability.values.reduce((sum, value) => sum + value.count, 0) : null;
}

export function toCollectionGridSection(
  metaobject: ShopifyMetaobject,
): CollectionGridSection | null {
  const fields = fieldMap(metaobject);
  const titles = (fields.get("titles")?.value ?? "").split(/\r?\n/);
  const collections: CollectionTile[] = referenceNodes(fields, "collections")
    .filter(isCollection)
    .map((collection, index) => {
      const title = titles[index]?.trim() || collection.title;
      return {
        handle: collection.handle,
        image: toImage(collection.image, title),
        productsCount: collectionProductsCount(collection.products),
        title,
      };
    });
  if (collections.length === 0) return null;
  return {
    ...sectionFrame(metaobject, fields),
    collections,
    layout: oneOf(fields, "layout", ["bento", "grid"] as const, "grid"),
    type: "collection-grid",
  };
}

function toCollageTile(metaobject: ShopifyMetaobject): CollageTile | null {
  const fields = fieldMap(metaobject);
  if (text(fields, "kind") === "quote") {
    const quote = text(fields, "quote");
    return quote
      ? { attribution: text(fields, "attribution"), id: metaobject.id, kind: "quote", quote }
      : null;
  }
  const title = text(fields, "title");
  const image = toImage(mediaImage(fields, "image"), title);
  if (!image && !title) return null;
  return {
    href: toHref(text(fields, "link")),
    id: metaobject.id,
    image,
    kind: "image",
    span: oneOf(fields, "span", ["default", "large"] as const, "default"),
    title,
  };
}

export function toEditorialCollageSection(
  metaobject: ShopifyMetaobject,
): EditorialCollageSection | null {
  const fields = fieldMap(metaobject);
  const tiles = referenceNodes(fields, "tiles")
    .filter(isMetaobject)
    .filter((node) => node.type === COLLAGE_TILE_TYPE)
    .map(toCollageTile)
    .filter((tile): tile is CollageTile => tile !== null);
  if (tiles.length === 0) return null;
  return { ...sectionFrame(metaobject, fields), tiles, type: "editorial-collage" };
}

// Trust items saved before the storefront took the Liquid icon set keep a matching glyph.
const LEGACY_BADGE_ICONS: Record<string, BadgeIconName> = {
  gift: "parcel",
  lock: "shield",
  returns: "return",
  shipping: "delivery",
  star: "award",
};

/** `none` draws no badge; an empty or unknown name takes the fallback. */
function badgeIcon(
  fields: Map<string, ShopifyMetaobjectField>,
  key: string,
  fallback: BadgeIconName | null,
): BadgeIconName | null {
  const value = fields.get(key)?.value?.trim() ?? "";
  if (value === "none") return null;
  if ((BADGE_ICONS as readonly string[]).includes(value)) return value as BadgeIconName;
  return LEGACY_BADGE_ICONS[value] ?? fallback;
}

function toTrustItem(metaobject: ShopifyMetaobject): TrustItem | null {
  const fields = fieldMap(metaobject);
  const label = text(fields, "label");
  if (!label) return null;
  return {
    description: text(fields, "description"),
    icon: badgeIcon(fields, "icon", "award"),
    id: metaobject.id,
    label,
  };
}

export function toTrustStripSection(metaobject: ShopifyMetaobject): TrustStripSection | null {
  const fields = fieldMap(metaobject);
  const items = referenceNodes(fields, "items")
    .filter(isMetaobject)
    .filter((node) => node.type === TRUST_ITEM_TYPE)
    .map(toTrustItem)
    .filter((item): item is TrustItem => item !== null);
  if (items.length === 0) return null;
  return {
    ...sectionFrame(metaobject, fields),
    items,
    layout: oneOf(fields, "layout", ["inline", "stacked"] as const, "stacked"),
    type: "trust-strip",
  };
}

export function toRichTextSection(metaobject: ShopifyMetaobject): RichTextSection | null {
  const fields = fieldMap(metaobject);
  const paragraphs = text(fields, "body")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const frame = sectionFrame(metaobject, fields);
  if (paragraphs.length === 0 && !frame.heading) return null;
  return {
    ...frame,
    alignment: oneOf(fields, "text_alignment", ["center", "left"] as const, "center"),
    button: button(fields, "button_label", "button_link"),
    contentWidth: text(fields, "content_width")
      ? int(fields, "content_width", { fallback: 100, max: 100, min: 40 })
      : null,
    paragraphs,
    type: "rich-text",
  };
}

export function toBlogPostsSection(metaobject: ShopifyMetaobject): BlogPostsSection {
  const fields = fieldMap(metaobject);
  return {
    ...sectionFrame(metaobject, fields),
    articlesCount: int(fields, "articles_count", { fallback: 3, max: 6, min: 2 }),
    blogHandle: text(fields, "blog_handle") || "news",
    type: "blog-posts",
    viewAll: button(fields, "view_all_label", "view_all_link"),
  };
}

function toHotspot(metaobject: { fields: ShopifyMetaobjectField[]; id: string }): Hotspot | null {
  const fields = fieldMap(metaobject);
  const product = mediaProduct(fields, "product");
  if (!product?.handle || !product.title) return null;
  return {
    id: metaobject.id,
    product: {
      handle: product.handle,
      image: toImage(product.featuredImage, product.title),
      price: product.priceRange?.minVariantPrice ?? null,
      title: product.title,
    },
    x: int(fields, "position_x", { fallback: 50, max: 100, min: 0 }),
    y: int(fields, "position_y", { fallback: 50, max: 100, min: 0 }),
  };
}

export function toHotspotSection(metaobject: ShopifyMetaobject): HotspotSection | null {
  const fields = fieldMap(metaobject);
  const frame = sectionFrame(metaobject, fields);
  const image = toImage(mediaImage(fields, "image"), frame.heading);
  if (!image) return null;
  const hotspots = referenceNodes(fields, "hotspots")
    .filter(isMetaobject)
    .filter((node) => node.type === HOTSPOT_TYPE)
    .map(toHotspot)
    .filter((hotspot): hotspot is Hotspot => hotspot !== null);
  return { ...frame, hotspots, image, type: "hotspot" };
}

const SECTION_TRANSFORMS: Record<string, (metaobject: ShopifyMetaobject) => PageSection | null> = {
  [BLOG_POSTS_SECTION_TYPE]: toBlogPostsSection,
  [COLLECTION_GRID_SECTION_TYPE]: toCollectionGridSection,
  [EDITORIAL_COLLAGE_SECTION_TYPE]: toEditorialCollageSection,
  [FEATURED_COLLECTION_SECTION_TYPE]: toFeaturedCollectionSection,
  [HERO_SECTION_TYPE]: toHeroSection,
  [HOTSPOT_SECTION_TYPE]: toHotspotSection,
  [IMAGE_WITH_TEXT_SECTION_TYPE]: toImageWithTextSection,
  [RICH_TEXT_SECTION_TYPE]: toRichTextSection,
  [TRUST_STRIP_SECTION_TYPE]: toTrustStripSection,
};

/** Unknown section types are skipped so a newer store schema never breaks an older storefront. */
export const ANNOUNCEMENT_BAR_TYPE = "corbel_announcement_bar";

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function announcementMessage(
  entry: unknown,
  sharedHref: string | null,
): AnnouncementMessage | null {
  const value =
    typeof entry === "string" && entry.trim().startsWith("{") ? (parseJson(entry) ?? entry) : entry;
  if (typeof value === "string") {
    const textValue = value.trim();
    return textValue ? { href: sharedHref, text: textValue } : null;
  }
  if (!value || typeof value !== "object") return null;
  const { link, text: textValue } = value as { link?: unknown; text?: unknown };
  if (typeof textValue !== "string" || !textValue.trim()) return null;
  return {
    href: typeof link === "string" ? toHref(link) : null,
    text: textValue.trim(),
  };
}

/** `messages` entries are plain text (linked to the shared `link`) or `{"text","link"}` objects with their own link. */
export function toAnnouncementBar(metaobject: ShopifyMetaobject): AnnouncementBar | null {
  const fields = fieldMap(metaobject);
  const parsed = parseJson(fields.get("messages")?.value ?? "[]");
  const sharedHref = toHref(text(fields, "link"));
  const messages = (Array.isArray(parsed) ? parsed : []).flatMap((entry) => {
    const message = announcementMessage(entry, sharedHref);
    return message ? [message] : [];
  });
  if (messages.length === 0) return null;
  return {
    messages,
    rotateSeconds: int(fields, "rotate_seconds", { fallback: 5, max: 10, min: 3 }),
    scheme: oneOf<ColorScheme>(fields, "color_scheme", COLOR_SCHEMES, "scheme-1"),
  };
}

export const FOOTER_TYPE = "corbel_footer";

export function toFooterSettings(metaobject: ShopifyMetaobject): FooterSettings {
  const fields = fieldMap(metaobject);
  const heading = text(fields, "visit_heading");
  const visitLines = text(fields, "visit_text")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const linkLabel = text(fields, "visit_link_label");
  const linkHref = toHref(text(fields, "visit_link_url"));
  return {
    copyright: text(fields, "copyright_text") || DEFAULT_COPYRIGHT,
    description: text(fields, "description"),
    showNewsletter: bool(fields, "show_newsletter", true),
    visit:
      heading || visitLines.length
        ? {
            heading,
            lines: visitLines,
            link: linkLabel && linkHref ? { href: linkHref, label: linkLabel } : null,
          }
        : null,
  };
}

export const PDP_STORY_TYPE = "corbel_pdp_story";

/** The story band every product page shares; null when it would have neither words nor image. */
export function toProductStory(metaobject: ShopifyMetaobject): ProductStory | null {
  const fields = fieldMap(metaobject);
  const heading = text(fields, "heading");
  const paragraphs = text(fields, "text")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const image = toImage(mediaImage(fields, "image"), heading);
  if (!heading && !image && paragraphs.length === 0) return null;
  const label = text(fields, "link_label");
  const href = toHref(text(fields, "link_url"));
  return {
    eyebrow: text(fields, "eyebrow"),
    heading,
    image,
    link: label && href ? { href, label } : null,
    paragraphs,
    scheme: oneOf<ColorScheme>(fields, "color_scheme", COLOR_SCHEMES, "scheme-1"),
  };
}

export const NEWSLETTER_POPUP_TYPE = "corbel_newsletter_popup";

export function toNewsletterPopup(metaobject: ShopifyMetaobject): NewsletterPopup | null {
  const fields = fieldMap(metaobject);
  if (!bool(fields, "enabled", false)) return null;
  const heading = text(fields, "heading") || "Join our list";
  return {
    buttonLabel: text(fields, "button_label") || "Subscribe",
    delaySeconds: int(fields, "delay_seconds", { fallback: 5, max: 60, min: 0 }),
    dismissDays: int(fields, "dismiss_days", { fallback: 30, max: 365, min: 1 }),
    heading,
    image: toImage(mediaImage(fields, "image"), ""),
    scrollPercent: int(fields, "scroll_percent", { fallback: 50, max: 90, min: 10 }),
    successMessage: text(fields, "success_message") || "Thank you — you're on the list.",
    text: text(fields, "text"),
    trigger: oneOf(fields, "trigger", ["delay", "scroll", "either"] as const, "delay"),
  };
}

export const AGE_VERIFIER_TYPE = "corbel_age_verifier";

export function toAgeVerifier(metaobject: ShopifyMetaobject): AgeVerifier | null {
  const fields = fieldMap(metaobject);
  if (!bool(fields, "enabled", false)) return null;
  return {
    confirmLabel: text(fields, "confirm_label") || "I am of legal age",
    declineLabel: text(fields, "decline_label") || "Leave",
    declinedMessage:
      text(fields, "declined_message") || "Sorry, you must be of legal age to visit this store.",
    heading: text(fields, "heading") || "Confirm your age",
    minimumAgeText:
      text(fields, "minimum_age_text") || "You must be of legal drinking age to enter this site.",
    scheme: oneOf<ColorScheme>(fields, "color_scheme", COLOR_SCHEMES, "scheme-1"),
  };
}

export function toSectionPage(raw: ShopifySectionPage): SectionPage {
  const nodes = raw.sections?.references?.nodes ?? [];
  const sections = nodes.filter(isMetaobject).flatMap((node) => {
    const section = SECTION_TRANSFORMS[node.type]?.(node);
    return section ? [section] : [];
  });

  // Only a hero at the very top can sit under the header; lower down the flag would hide its copy.
  return {
    handle: raw.handle,
    sections: sections.map((section, index) =>
      section.type === "hero" && index > 0 && section.overlayHeader
        ? { ...section, overlayHeader: false }
        : section,
    ),
  };
}

export const MEGA_MENU_TYPE = "corbel_mega_menu";

const MEGA_MENU_IMAGE_RATIOS: readonly MegaMenuImageRatio[] = [
  "adapt",
  "banner",
  "landscape",
  "portrait",
  "square",
  "wide",
];

export function toMegaMenu(metaobject: ShopifyMetaobject): MegaMenu | null {
  const fields = fieldMap(metaobject);
  const trigger = text(fields, "trigger");
  if (!trigger) return null;
  const heading = text(fields, "heading");
  const collection = mediaReference(fields, "featured_collection");
  return {
    buttonLabel: text(fields, "button_label"),
    featuredCollection: collection?.__typename === "Collection" ? collection.handle : null,
    featuredCount: int(fields, "featured_count", { fallback: 2, max: 6, min: 0 }),
    heading,
    image: toImage(mediaImage(fields, "promo_image"), heading || trigger),
    // Liquid's mega promo image_ratio defaults to banner.
    imageRatio: oneOf(fields, "image_ratio", MEGA_MENU_IMAGE_RATIOS, "banner"),
    link: toHref(text(fields, "link")),
    showThumbnails: bool(fields, "show_thumbnails", false),
    subheading: text(fields, "subheading"),
    trigger,
  };
}
