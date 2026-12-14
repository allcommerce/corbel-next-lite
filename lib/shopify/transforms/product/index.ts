import { flattenConnection } from "@shopify/hydrogen";

import { playableSources } from "@/lib/media";
import type { Image, ProductMedia, Video } from "@/lib/media/types";
import { isSwatchOption, optionValueColor } from "@/lib/product";
import type {
  Category,
  FbtProduct,
  OptionValue,
  OptionValueSwatch,
  ProductCard,
  ProductCardSwatch,
  ProductDetailTab,
  ProductDetails,
  ProductOption,
  ProductVariant,
} from "@/lib/product/types";
import type {
  ShopifyCategory,
  ShopifyFbtProduct,
  ShopifyFilterableOptionValue,
  ShopifyImage,
  ShopifyMediaNode,
  ShopifyOption,
  ShopifyOptionValueSwatch,
  ShopifyProduct,
  ShopifyProductCard,
  ShopifyVariant,
} from "@/lib/shopify/transforms/product/types";

export function transformImage(image: ShopifyImage | null | undefined): Image | null {
  if (!image) return null;
  return {
    url: image.url,
    altText: image.altText ?? "",
    width: image.width ?? 0,
    height: image.height ?? 0,
  };
}

function imageRatio(image: Image | null): number {
  return image && image.width > 0 && image.height > 0 ? image.width / image.height : 1;
}

// Liquid's media.aspect_ratio, else its preview image's, else square.
export function transformProductMedia(node: ShopifyMediaNode): ProductMedia | null {
  const alt = node.alt ?? "";
  if (node.__typename === "MediaImage") {
    const image = transformImage(node.image);
    return image ? { alt, id: node.id, image, type: "image" } : null;
  }
  if (node.__typename === "ExternalVideo") {
    const previewImage = transformImage(node.previewImage);
    if (node.host !== "YOUTUBE" && node.host !== "VIMEO") return null;
    if (!URL.canParse(node.embedUrl)) return null;
    return {
      alt,
      aspectRatio: imageRatio(previewImage),
      embedUrl: node.embedUrl,
      host: node.host,
      id: node.id,
      previewImage,
      type: "external_video",
    };
  }
  if (node.__typename === "Model3d" || node.__typename === "Video") {
    if (node.sources.length === 0) return null;
    const previewImage = transformImage(node.previewImage);
    const sized = node.__typename === "Video" ? node.sources.find((s) => s.width > 0) : undefined;
    return {
      alt,
      aspectRatio: sized ? sized.width / sized.height : imageRatio(previewImage),
      id: node.id,
      previewImage,
      sources:
        node.__typename === "Video"
          ? playableSources(node.sources).map(({ height, mimeType, url, width }) => ({
              height,
              mimeType,
              url,
              width,
            }))
          : node.sources.map(({ mimeType, url }) => ({ mimeType, url })),
      type: node.__typename === "Video" ? "video" : "model",
    };
  }
  return null;
}

function extractMediaFromProduct(product: ShopifyProduct): {
  images: Image[];
  media: ProductMedia[];
  videos: Video[];
} {
  const images: Image[] = [];
  const media: ProductMedia[] = [];
  const videos: Video[] = [];

  for (const node of flattenConnection<ShopifyMediaNode>(product.media)) {
    const item = transformProductMedia(node);
    if (item) media.push(item);
    if (node.__typename === "MediaImage") {
      const img = transformImage(node.image);
      if (img) images.push(img);
    } else if (node.__typename === "Video") {
      const mp4Sources = node.sources.filter((s) => s.mimeType.startsWith("video/mp4"));
      const bestSource = mp4Sources.sort((a, b) => b.width - a.width)[0] ?? node.sources[0];
      if (bestSource) {
        videos.push({
          url: bestSource.url,
          previewImage: transformImage(node.previewImage),
          width: bestSource.width,
          height: bestSource.height,
        });
      }
    }
  }

  return { images, media, videos };
}

function transformCategory(category: ShopifyCategory | null | undefined): Category | null {
  if (!category) return null;
  const cappedAncestors = category.ancestors.slice(-2);
  return {
    id: category.id,
    name: category.name,
    ancestors: cappedAncestors.map((a) => ({
      id: a.id,
      name: a.name,
      ancestors: [],
    })),
  };
}

export function transformVariant(variant: ShopifyVariant): ProductVariant {
  return {
    id: variant.id,
    title: variant.title,
    availableForSale: variant.availableForSale,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice ?? undefined,
    productHandle: variant.product.handle,
    productTitle: variant.product.title,
    selectedOptions: variant.selectedOptions,
    image: transformImage(variant.image),
    components: variant.components.nodes,
    requiresComponents: variant.requiresComponents,
    requiresSellingPlan: variant.product.requiresSellingPlan,
    sku: variant.sku || undefined,
    taxable: variant.taxable,
  };
}

function transformSwatch(swatch: ShopifyOptionValueSwatch): OptionValueSwatch | undefined {
  if (!swatch) return undefined;
  const result: OptionValueSwatch = {};
  if (swatch.color) result.color = swatch.color;
  if (swatch.image?.previewImage?.url) result.image = swatch.image.previewImage.url;
  if (!result.color && !result.image) return undefined;
  return result;
}

function transformOption(option: ShopifyOption): ProductOption {
  return {
    id: option.id,
    name: option.name,
    values: option.optionValues.map((value): OptionValue => {
      const firstSelectableVariant = value.firstSelectableVariant
        ? transformVariant(value.firstSelectableVariant)
        : undefined;
      return {
        firstSelectableVariant,
        id: value.name,
        image: firstSelectableVariant?.image?.url,
        name: value.name,
        swatch: transformSwatch(value.swatch),
      };
    }),
  };
}

// The second product image, shown on hover; none when it repeats the featured image.
function cardHoverImage(product: ShopifyProductCard): Image | null {
  const second = product.images?.nodes.find((image) => image.url !== product.featuredImage?.url);
  return transformImage(second);
}

const NEW_BADGE_MS = 30 * 24 * 60 * 60 * 1000;

/** badge.liquid's New: 30 days from publishing while for sale; returns the end date, which cached cards enforce. */
export function newBadgeUntil(
  publishedAt: string | null | undefined,
  availableForSale: boolean,
  now = Date.now(),
): string | undefined {
  const published = Date.parse(publishedAt ?? "");
  if (!availableForSale || !Number.isFinite(published)) return undefined;
  const until = published + NEW_BADGE_MS;
  return until > now ? new Date(until).toISOString() : undefined;
}

function transformProductCard(
  product: ShopifyProductCard,
  selectedOptionValue?: string,
): ProductCard {
  const defaultVariant = product.selectedOrFirstAvailableVariant;
  const colorOption = product.options?.find(
    (option) =>
      option.name.toLowerCase().includes("colo") ||
      option.optionValues.some((value) => value.swatch?.color || value.swatch?.image),
  );
  const matchedValue = colorOption?.optionValues.find(
    (value) => value.name.toLowerCase() === selectedOptionValue?.toLowerCase(),
  );
  const matchedVariant =
    matchedValue && "firstSelectableVariant" in matchedValue
      ? (matchedValue as ShopifyFilterableOptionValue).firstSelectableVariant
      : undefined;
  const cardVariant = matchedVariant ?? defaultVariant;

  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    featuredImage: transformImage(matchedVariant?.image ?? product.featuredImage),
    hasOptions: (product.options ?? []).some((option) => option.optionValues.length > 1),
    hoverImage: matchedVariant ? null : cardHoverImage(product),
    price: product.priceRange.minVariantPrice,
    maxPrice: product.priceRange.maxVariantPrice,
    compareAtPrice: product.compareAtPriceRange.minVariantPrice,
    vendor: product.vendor || undefined,
    availableForSale: product.availableForSale,
    isGiftCard: product.isGiftCard,
    newUntil: newBadgeUntil(product.publishedAt, product.availableForSale),
    defaultVariantSelectedOptions: cardVariant?.selectedOptions ?? [],
    swatches: transformCardSwatches(product.options),
  };
}

/** Liquid swatch-color's neutral dot for a natively swatched option's value with no colour of its own. */
const FALLBACK_SWATCH_COLOR = "#CCCCCC";

/** The card swatch row per option-swatch-mode.liquid, each dot coloured as swatch-style.liquid resolves it. */
export function transformCardSwatches(
  options:
    | ReadonlyArray<{
        name: string;
        optionValues: ReadonlyArray<{
          name: string;
          swatch?: {
            color?: string | null;
            image?: { previewImage?: { url: string } | null } | null;
          } | null;
        }>;
      }>
    | undefined,
): ProductCardSwatch[] {
  const resolved = (options ?? []).map((entry) => ({
    name: entry.name,
    values: entry.optionValues.map((value) => ({
      name: value.name,
      swatch: {
        color: value.swatch?.color ?? undefined,
        image: value.swatch?.image?.previewImage?.url,
      },
    })),
  }));
  const option = resolved.find(isSwatchOption);
  return (option?.values ?? []).map(({ name, swatch }) => ({
    color: swatch.image
      ? swatch.color
      : (swatch.color ?? optionValueColor(name) ?? FALLBACK_SWATCH_COLOR),
    image: swatch.image,
    name,
    optionName: option!.name,
  }));
}

export function transformFilteredShopifyProductCard(
  product: ShopifyProductCard,
  selectedOptionValue?: string,
): ProductCard {
  return transformProductCard(product, selectedOptionValue);
}

export function transformShopifyProductCard(product: ShopifyProductCard): ProductCard {
  return transformProductCard(product);
}

/** One price for every variant, so it can sit outside the product form. */
export function hasUniformPriceRange(
  product: Pick<ShopifyProduct, "compareAtPriceRange" | "priceRange">,
): boolean {
  const { compareAtPriceRange, priceRange } = product;
  if (priceRange.minVariantPrice.amount !== priceRange.maxVariantPrice.amount) return false;
  if (priceRange.minVariantPrice.currencyCode !== priceRange.maxVariantPrice.currencyCode) {
    return false;
  }
  return compareAtPriceRange.minVariantPrice.amount === compareAtPriceRange.maxVariantPrice.amount;
}

// Metafields the store has not defined or filled come back as null or blank; they render no tab.
export function transformProductDetailTabs(
  metafields: ReadonlyArray<{ key: string; value: string } | null> | undefined,
): ProductDetailTab[] {
  return (metafields ?? []).flatMap((field) =>
    field?.value.trim() ? [{ key: field.key, value: field.value.trim() }] : [],
  );
}

// A list.single_line_text_field value is a JSON array of strings; anything else draws no highlights.
export function transformHighlights(value: string | null | undefined): string[] {
  if (!value) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item) => (typeof item === "string" && item.trim() ? [item.trim()] : []));
}

export function transformFbtProduct(product: ShopifyFbtProduct): FbtProduct {
  // A variant that needs a bundle builder cannot go in as a plain line, so FBT never offers it.
  const variants = product.variants.nodes
    .filter((variant) => !(variant.requiresComponents && variant.components.nodes.length === 0))
    .map((variant) => ({
      availableForSale: variant.availableForSale,
      id: variant.id,
      image: transformImage(variant.image),
      price: variant.price,
      selectedOptions: variant.selectedOptions,
      title: variant.title,
    }));
  // Values beyond the loaded variants could never resolve to a line, so the pickers leave them out.
  const loaded = new Set(
    variants.flatMap((variant) =>
      variant.selectedOptions.map(({ name, value }) => `${name} ${value}`),
    ),
  );
  return {
    availableForSale: product.availableForSale,
    featuredImage: transformImage(product.featuredImage),
    handle: product.handle,
    id: product.id,
    isGiftCard: product.isGiftCard,
    options: product.options.map((option) => {
      const values = option.optionValues.filter((value) =>
        loaded.has(`${option.name} ${value.name}`),
      );
      return {
        name: option.name,
        swatches: Object.fromEntries(
          values.flatMap((value) => {
            const swatch = transformSwatch(value.swatch);
            return swatch ? [[value.name, swatch]] : [];
          }),
        ),
        values: values.map((value) => value.name),
      };
    }),
    requiresSellingPlan: product.requiresSellingPlan,
    title: product.title,
    variants,
  };
}

export function transformShopifyProductDetails(product: ShopifyProduct): ProductDetails {
  const variants = product.variants
    ? flattenConnection(product.variants).map(transformVariant)
    : undefined;
  const defaultVariant = product.selectedOrFirstAvailableVariant
    ? transformVariant(product.selectedOrFirstAvailableVariant)
    : (variants?.find((v) => v.availableForSale) ?? variants?.[0]);
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    featuredImage: transformImage(product.featuredImage),
    price: product.priceRange.minVariantPrice,
    maxPrice: product.priceRange.maxVariantPrice,
    compareAtPrice: product.compareAtPriceRange.minVariantPrice,
    vendor: product.vendor || undefined,
    availableForSale: product.availableForSale,
    isGiftCard: product.isGiftCard,
    adjacentVariants: product.adjacentVariants.map(transformVariant),
    allVariantsInStock:
      !product.encodedVariantExistence ||
      product.encodedVariantExistence === product.encodedVariantAvailability,
    hasUniformPricing: hasUniformPriceRange(product),
    variantsCount: product.variantsCount?.count ?? variants?.length ?? 0,
    defaultVariant,
    defaultVariantSelectedOptions: defaultVariant?.selectedOptions ?? [],
    defaultVariantSku: product.selectedOrFirstAvailableVariant?.sku || undefined,
    description: product.description,
    descriptionHtml: product.descriptionHtml,
    details: transformProductDetailTabs(product.details),
    highlights: transformHighlights(product.highlights?.value),
    encodedVariantAvailability: product.encodedVariantAvailability ?? undefined,
    encodedVariantExistence: product.encodedVariantExistence ?? undefined,
    ...extractMediaFromProduct(product),
    variants,
    variantsComplete: Boolean(
      variants?.length && product.variants?.pageInfo?.hasNextPage === false,
    ),
    hasOptions: product.options.some((option) => option.optionValues.length > 1),
    options: product.options.map(transformOption),
    seo: {
      title: product.seo.title || product.title,
      description: product.seo.description || product.description,
    },
    category: transformCategory(product.category),
    updatedAt: product.updatedAt,
    priceRange: product.priceRange,
    compareAtPriceRange: product.compareAtPriceRange,
    currencyCode: product.priceRange.minVariantPrice.currencyCode,
  };
}
