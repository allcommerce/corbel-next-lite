import type { Image } from "@/lib/media/types";
import type { Money } from "@/lib/money/types";

export type ContentPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center-center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export type TextAlignment = "left" | "center" | "right";

export type SectionHeight = "small" | "medium" | "large" | "full";

export interface SectionButton {
  href: string;
  label: string;
}

export type HeroSlideMedia =
  | { image: Image; mobileImage: Image | null; type: "image" }
  | { poster: Image | null; sources: { mimeType: string; url: string }[]; type: "video" }
  | { poster: Image | null; type: "external-video"; url: string }
  | { type: "none" };

export interface HeroSlide {
  alignment: TextAlignment;
  buttons: SectionButton[];
  eyebrow: string;
  heading: string;
  id: string;
  media: HeroSlideMedia;
  /** Hex colour whose tone (light or dark) picks a white or black scrim over the scheme's own; its text takes the opposite. */
  overlayColor: string | null;
  /** 0–100: strength of the scrim or box behind the text. */
  overlayOpacity: number;
  /** `scrim`: a fade from the text's side in the page colour; `box`: a tinted card behind the text. */
  overlayStyle: "box" | "scrim";
  position: ContentPosition;
  text: string;
}

export interface HeroSection {
  autoplay: boolean;
  /** Seconds each slide stays before autoplay advances. */
  autoplayInterval: number;
  height: SectionHeight;
  id: string;
  mobileHeight: SectionHeight;
  /** As the first section, the header sits transparent over it until the page scrolls. */
  overlayHeader: boolean;
  pauseOnHover: boolean;
  scheme: ColorScheme;
  showArrows: boolean;
  showPagination: boolean;
  slides: HeroSlide[];
  transition: "fade" | "slide";
  type: "hero";
}

export const COLOR_SCHEMES = [
  "scheme-1",
  "scheme-2",
  "scheme-3",
  "scheme-4",
  "scheme-5",
  "scheme-6",
] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

export interface AnnouncementMessage {
  href: string | null;
  text: string;
}

export interface AnnouncementBar {
  messages: AnnouncementMessage[];
  /** Seconds each message stays before the next one fades in. */
  rotateSeconds: number;
  scheme: ColorScheme;
}

/** Site-wide newsletter sign-up dialog; opens once per visitor until dismissed. */
export interface NewsletterPopup {
  buttonLabel: string;
  /** Days the popup stays closed after the visitor dismisses it. */
  dismissDays: number;
  delaySeconds: number;
  heading: string;
  image: Image | null;
  scrollPercent: number;
  successMessage: string;
  text: string;
  trigger: "delay" | "either" | "scroll";
}

/** Full-screen gate asking first-time visitors to confirm their age. */
export interface AgeVerifier {
  confirmLabel: string;
  declineLabel: string;
  declinedMessage: string;
  heading: string;
  minimumAgeText: string;
  scheme: ColorScheme;
}

/** Settings every content section shares: header copy, colour scheme, vertical padding in px. */
export interface SectionFrame {
  eyebrow: string;
  heading: string;
  /** Eyebrow, heading and subheading alignment; Liquid centres them by default. */
  headerAlignment: "center" | "left";
  id: string;
  paddingBottom: number;
  paddingTop: number;
  scheme: ColorScheme;
  subheading: string;
}

export interface FeaturedCollectionSection extends SectionFrame {
  /** `null` shows the store's catalog in search order, like /collections/all. */
  collectionHandle: string | null;
  columnsDesktop: number;
  /** `carousel` scrolls one row sideways; `grid` wraps into rows. */
  layout: "carousel" | "grid";
  productsCount: number;
  showVendor: boolean;
  type: "featured-collection";
  viewAll: SectionButton | null;
}

export interface ImageWithTextSection extends SectionFrame {
  button: SectionButton | null;
  /** `link` is an underlined text link with an arrow; `outline` a bordered button. */
  buttonStyle: "link" | "outline";
  image: Image | null;
  imagePosition: "left" | "right";
  /**
   * `landscape` is Liquid's image-with-text: a muted band, the photo at 4:3 on desktops.
   * `portrait` is its about-story block: the scheme's own ground, the photo at 4:5 beside centred copy;
   * `square` the same block at the story's 1:1 image ratio.
   */
  imageRatio: "landscape" | "portrait" | "square";
  /** Image share of the row on desktop: `narrow` 40%, `equal` 50%, `wide` 70%. */
  imageWidth: "equal" | "narrow" | "wide";
  text: string;
  type: "image-with-text";
}

export interface CollectionTile {
  handle: string;
  image: Image | null;
  /** `null` past 250 products when Shopify returns no availability facet to count from. */
  productsCount: number | null;
  title: string;
}

export interface CollectionGridSection extends SectionFrame {
  collections: CollectionTile[];
  /** "bento" gives the first collection a double-height tile. */
  layout: "bento" | "grid";
  type: "collection-grid";
}

export type CollageTile =
  | {
      href: string | null;
      id: string;
      image: Image | null;
      kind: "image";
      span: "default" | "large";
      title: string;
    }
  | { attribution: string; id: string; kind: "quote"; quote: string };

export interface EditorialCollageSection extends SectionFrame {
  tiles: CollageTile[];
  type: "editorial-collage";
}

/** The Liquid theme's icon set for trust items, in its editor order. */
export const BADGE_ICONS = [
  "leaf",
  "certificate",
  "shield",
  "recycle",
  "droplet",
  "award",
  "delivery",
  "return",
  "calendar",
  "clock",
  "pin",
  "route",
  "mail",
  "chat",
  "check-circle",
  "tag",
  "parcel",
  "signature",
  "kiln",
  "compass",
  "grain",
  "chisel",
  "needle",
  "spool",
  "swatch",
  "tape",
  "ruler",
  "hourglass",
  "sun",
  "coaster",
  "cushion",
  "hanger",
  "button",
  "no-dryer",
  "plate",
  "vase",
  "lamp",
  "tile",
  "flask",
  "list",
  "refill",
  "dropper",
  "tube",
  "foam",
  "spray",
  "brief",
  "glaze",
  "coat",
  "jacket",
  "sweater",
  "trousers",
  "barrier",
  "yarn",
  "scissors",
  "cloth",
  "heart",
] as const;

export type BadgeIconName = (typeof BADGE_ICONS)[number];

export interface TrustItem {
  description: string;
  /** `null` draws no badge. */
  icon: BadgeIconName | null;
  id: string;
  label: string;
}

export interface TrustStripSection extends SectionFrame {
  items: TrustItem[];
  /** `stacked` centres each item with its icon above the label; `inline` puts the icon beside it. */
  layout: "inline" | "stacked";
  type: "trust-strip";
}

export interface BlogPostsSection extends SectionFrame {
  articlesCount: number;
  blogHandle: string;
  type: "blog-posts";
  viewAll: SectionButton | null;
}

export interface HotspotProduct {
  handle: string;
  image: Image | null;
  price: Money | null;
  title: string;
}

export interface Hotspot {
  id: string;
  product: HotspotProduct;
  /** Percent from the image's left edge. */
  x: number;
  /** Percent from the image's top edge. */
  y: number;
}

export interface HotspotSection extends SectionFrame {
  hotspots: Hotspot[];
  image: Image;
  type: "hotspot";
}

export type PageSection =
  | BlogPostsSection
  | CollectionGridSection
  | EditorialCollageSection
  | FeaturedCollectionSection
  | HeroSection
  | HotspotSection
  | ImageWithTextSection
  | RichTextSection
  | TrustStripSection;

export interface RichTextSection extends SectionFrame {
  alignment: "center" | "left";
  button: SectionButton | null;
  /** Percent of the container the copy may take from 750px; null keeps the default reading measure. */
  contentWidth: number | null;
  paragraphs: string[];
  type: "rich-text";
}

export interface SectionPage {
  handle: string;
  sections: PageSection[];
}
