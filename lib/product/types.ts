import type { ProductInput } from "@shopify/hydrogen";

import type { CommerceLocale } from "@/lib/config/types";
import type { Image, ProductMedia, Video } from "@/lib/media/types";
import type { Money } from "@/lib/money/types";
import type { PageInfo } from "@/lib/pagination/types";
import type { ColorScheme } from "@/lib/sections/types";
import type { SEO } from "@/lib/seo/types";

export type SelectedOptions = Record<string, string>;

export type ProductFormVariant = Pick<
  ProductVariant,
  | "availableForSale"
  | "compareAtPrice"
  | "id"
  | "image"
  | "price"
  | "requiresSellingPlan"
  | "selectedOptions"
  | "sku"
  | "taxable"
  | "title"
> & {
  product: { handle: string; title: string };
  requiresBundleConfiguration: boolean;
};

// The store only forwards `swatch` per value, so the variant thumbnail rides along with it.
export interface ProductFormSwatch extends OptionValueSwatch {
  variantImage?: string;
}

export type ProductFormInput = ProductInput<ProductFormVariant> & {
  options: Array<{
    name: string;
    optionValues: Array<{
      firstSelectableVariant: ProductFormVariant | null;
      name: string;
      swatch?: ProductFormSwatch;
    }>;
  }>;
};

interface OptionValueState {
  available: boolean;
  crossProduct: boolean;
  exists: boolean;
  href: string;
  image?: string;
  name: string;
  selected: boolean;
  swatch?: OptionValueSwatch;
}

export interface OptionGroupState {
  name: string;
  values: OptionValueState[];
}

export interface ProductCard {
  availableForSale: boolean;
  compareAtPrice?: Money;
  defaultVariantSelectedOptions?: SelectedOption[];
  featuredImage: Image | null;
  handle: string;
  /** True when shoppers choose between variants, so quick add asks for options first. */
  hasOptions: boolean;
  /** Second product image a card fades to on hover. */
  hoverImage?: Image | null;
  id: string;
  isGiftCard: boolean;
  /** When the New badge stops showing (published + 30 days); absent when the product is not new. */
  newUntil?: string;
  maxPrice: Money;
  price: Money;
  /** Colour swatches of the product's swatch option, empty when it has none. */
  swatches?: ProductCardSwatch[];
  title: string;
  vendor?: string;
}

export interface ProductCardSwatch {
  color?: string;
  image?: string;
  name: string;
  optionName: string;
}

/** The product a product's custom.pair_well_with metafield names. */
export interface RecentlyViewedProduct {
  /** The market `price` was read in; absent on views recorded before markets. */
  country?: CommerceLocale["country"];
  featuredImage: Image | null;
  handle: string;
  id: string;
  price: Money;
  title: string;
  /** Absent on views recorded before vendors were stored. */
  vendor?: string;
}

export interface ProductPage {
  pageInfo: PageInfo;
  products: ProductCard[];
}

export interface FbtVariant {
  availableForSale: boolean;
  id: string;
  image: Image | null;
  price: Money;
  selectedOptions: SelectedOption[];
  title: string;
}

/** A "Frequently bought together" companion: its first 20 addable variants and only the option values they carry. */
/** One width of the FBT card pickers in px; `inset` is a pill's padding and border, both sides. */
export interface FbtOptionGeometry {
  cardWidth: number;
  label: { fontSize: number; tracking: number };
  pill: { fontSize: number; gap: number; inset: number; minWidth: number };
  swatch: { gap: number; size: number };
}

export interface FbtProduct {
  availableForSale: boolean;
  featuredImage: Image | null;
  handle: string;
  id: string;
  isGiftCard: boolean;
  /** `swatches` holds each value's native Shopify swatch, keyed by value name. */
  options: Array<{ name: string; swatches: Record<string, OptionValueSwatch>; values: string[] }>;
  requiresSellingPlan: boolean;
  title: string;
  variants: FbtVariant[];
}

export type FbtSource = "complementary" | "manual" | "related";

export interface FbtCompanions {
  products: FbtProduct[];
  source: FbtSource | null;
}

export interface ProductDetailTab {
  key: string;
  value: string;
}

export interface ProductDetails extends ProductCard {
  /** Sparse variant cache around the default variant; feeds Hydrogen's product form store. */
  adjacentVariants: ProductVariant[];
  allVariantsInStock: boolean;
  category?: Category | null;
  compareAtPriceRange?: {
    maxVariantPrice: Money;
    minVariantPrice: Money;
  };
  currencyCode: string;
  defaultVariant?: ProductVariant;
  defaultVariantSku?: string;
  description: string;
  descriptionHtml: string;
  /** Materials, dimensions, care, and shipping copy from `product.*` metafields, in that order. */
  details: ProductDetailTab[];
  encodedVariantAvailability?: string;
  encodedVariantExistence?: string;
  hasUniformPricing: boolean;
  /** Bullet points from the product.highlights metafield (list.single_line_text_field); empty when unset. */
  highlights: string[];
  images: Image[];
  /** Every media type in the merchant's order; `images` and `videos` split the same list for the product page. */
  media: ProductMedia[];
  options: ProductOption[];
  priceRange: {
    maxVariantPrice: Money;
    minVariantPrice: Money;
  };
  seo: SEO;
  updatedAt: string;
  /** At most the first 250; `variantsComplete` says whether that is every variant. */
  variants?: ProductVariant[];
  variantsComplete: boolean;
  variantsCount: number;
  videos: Video[];
}

export interface ProductVariant {
  availableForSale: boolean;
  compareAtPrice?: Money;
  /** At most the first component: enough to tell a fixed bundle from one the shopper must build. */
  components: { quantity: number }[];
  id: string;
  image: Image | null;
  price: Money;
  /** Differs from the page's handle for combined-listing option values. */
  productHandle: string;
  productTitle: string;
  requiresComponents: boolean;
  requiresSellingPlan: boolean;
  selectedOptions: SelectedOption[];
  sku?: string;
  taxable?: boolean;
  title: string;
}

export interface ProductOption {
  id: string;
  name: string;
  values: OptionValue[];
}

export interface OptionValueSwatch {
  color?: string;
  image?: string;
}

export interface OptionValue {
  firstSelectableVariant?: ProductVariant;
  id: string;
  image?: string;
  name: string;
  swatch?: OptionValueSwatch;
}

export interface SelectedOption {
  name: string;
  value: string;
}

export interface Category {
  ancestors: Category[];
  id: string;
  name: string;
}

export interface ProductShareLink {
  href: string;
  label: string;
  network: "email" | "facebook" | "pinterest" | "whatsapp" | "x";
}

/** The shared story band below every product page, from the corbel_pdp_story entry. */
export interface ProductStory {
  eyebrow: string;
  heading: string;
  image: Image | null;
  link: { href: string; label: string } | null;
  /** Split on blank lines. */
  paragraphs: string[];
  scheme: ColorScheme;
}
