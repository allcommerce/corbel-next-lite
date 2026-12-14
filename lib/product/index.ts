import { buildProductSelectionSearchParams, getSelectedProductOptions } from "@shopify/hydrogen";

import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import type { Image, ProductMedia } from "@/lib/media/types";
import { formatPrice, sumMoney } from "@/lib/money";
import type { Money } from "@/lib/money/types";
import type {
  FbtCompanions,
  FbtOptionGeometry,
  FbtProduct,
  FbtSource,
  FbtVariant,
  OptionValueSwatch,
  ProductDetails,
  ProductOption,
  ProductShareLink,
  ProductVariant,
  RecentlyViewedProduct,
  SelectedOption,
} from "@/lib/product/types";

import type {
  OptionGroupState,
  ProductFormInput,
  ProductFormVariant,
  SelectedOptions,
} from "./types";

// URLs carry lowercased option names and values; canonicalize both against the product before Shopify sees them.
export function parseSelectedOptions(
  options: ProductOption[],
  searchParams: Record<string, string | string[] | undefined>,
): SelectedOptions {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(searchParams)) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value !== undefined) params.set(key, value);
  }
  const optionsByLowerName = new Map(options.map((option) => [option.name.toLowerCase(), option]));
  const selected: SelectedOptions = {};
  for (const { name, value } of getSelectedProductOptions({ searchParams: params })) {
    const option = optionsByLowerName.get(name.toLowerCase());
    if (!option) continue;
    const match = option.values.find((v) => v.name.toLowerCase() === value.toLowerCase());
    selected[option.name] = match?.name ?? value;
  }
  return selected;
}

export function toStaticOptionGroups(product: ProductDetails): OptionGroupState[] {
  return product.options.map((option) => ({
    name: option.name,
    values: option.values.map((value) => ({
      available: true,
      crossProduct: false,
      exists: true,
      href: buildProductUrl(product.handle, [{ name: option.name, value: value.name }]),
      image: value.image,
      name: value.name,
      selected: false,
      swatch: value.swatch,
    })),
  }));
}

// Customized bundle parents have no fixed components, so they cannot be added without a bundle builder.
export function requiresBundleConfiguration(
  variant: Pick<ProductVariant, "components" | "requiresComponents">,
): boolean {
  return variant.requiresComponents && variant.components.length === 0;
}

// Only the bundle gating boolean crosses the client boundary.
function toProductFormVariant(variant: ProductVariant): ProductFormVariant {
  return {
    availableForSale: variant.availableForSale,
    compareAtPrice: variant.compareAtPrice,
    id: variant.id,
    image: variant.image,
    price: variant.price,
    product: { handle: variant.productHandle, title: variant.productTitle },
    requiresBundleConfiguration: requiresBundleConfiguration(variant),
    requiresSellingPlan: variant.requiresSellingPlan,
    selectedOptions: variant.selectedOptions,
    sku: variant.sku,
    taxable: variant.taxable,
    title: variant.title,
  };
}

// The store seeds its selection from selectedOrFirstAvailableVariant, so the URL-resolved variant goes there.
export function toProductFormInput(
  product: ProductDetails,
  selectedVariant: ProductVariant | undefined,
): ProductFormInput {
  return {
    adjacentVariants: product.adjacentVariants.map(toProductFormVariant),
    encodedVariantAvailability: product.encodedVariantAvailability ?? null,
    encodedVariantExistence: product.encodedVariantExistence ?? null,
    handle: product.handle,
    id: product.id,
    options: product.options.map((option) => ({
      name: option.name,
      optionValues: option.values.map((value) => ({
        firstSelectableVariant: value.firstSelectableVariant
          ? toProductFormVariant(value.firstSelectableVariant)
          : null,
        name: value.name,
        swatch:
          value.swatch || value.image ? { ...value.swatch, variantImage: value.image } : undefined,
      })),
    })),
    priceRange: product.priceRange,
    selectedOrFirstAvailableVariant: selectedVariant ? toProductFormVariant(selectedVariant) : null,
    title: product.title,
    vendor: product.vendor ?? null,
  };
}

// Combined-listing option values load another product's variant, which this product's variant query never returns.
function findVariant(
  product: ProductDetails,
  variants: Array<ProductVariant | undefined>,
  selectedOptions: SelectedOptions,
): ProductVariant | undefined {
  const optionCount = Object.keys(selectedOptions).length;
  return variants.find(
    (variant) =>
      variant?.productHandle === product.handle &&
      variant.selectedOptions.length === optionCount &&
      variant.selectedOptions.every((option) => selectedOptions[option.name] === option.value),
  );
}

export function findLoadedVariant(
  product: ProductDetails,
  selectedOptions: SelectedOptions,
): ProductVariant | undefined {
  return findVariant(
    product,
    [
      product.defaultVariant,
      ...product.adjacentVariants,
      ...product.options.flatMap((option) =>
        option.values.map((value) => value.firstSelectableVariant),
      ),
    ],
    selectedOptions,
  );
}

// Only a complete variant list answers; a missing combination returns nothing.
export function findListedVariant(
  product: ProductDetails,
  selectedOptions: SelectedOptions,
): ProductVariant | undefined {
  if (!product.variantsComplete || !product.variants) return undefined;
  return findVariant(product, product.variants, selectedOptions);
}

export function defaultSelectedOptions(product: ProductDetails): SelectedOptions {
  const selected: SelectedOptions = {};
  for (const option of product.defaultVariant?.selectedOptions ??
    product.defaultVariantSelectedOptions ??
    []) {
    selected[option.name] = option.value;
  }
  return selected;
}

export function toSelectedOptionList(selectedOptions: SelectedOptions): SelectedOption[] {
  return Object.entries(selectedOptions).map(([name, value]) => ({ name, value }));
}

export function buildProductUrl(
  handle: string,
  selectedOptions: readonly SelectedOption[],
  base?: URLSearchParams,
): string {
  const searchParams = buildProductSelectionSearchParams({
    base,
    optionNames: base ? [...base.keys()].filter((key) => isOptionParam(key, selectedOptions)) : [],
    selectedOptions,
  });
  return searchParams.size > 0 ? `/products/${handle}?${searchParams}` : `/products/${handle}`;
}

// Inbound URLs may carry lowercased option names; strip them case-insensitively so they don't linger next to the new selection.
function isOptionParam(key: string, selectedOptions: readonly SelectedOption[]): boolean {
  const lower = key.toLowerCase();
  return selectedOptions.some((option) => option.name.toLowerCase() === lower);
}

// Liquid's snippets/swatch-color.liquid: named theme colours, then plain CSS colour names.
const OPTION_VALUE_COLORS: Record<string, string> = {
  black: "#1A1A1A",
  "black marble": "#2A2A2A",
  blush: "#D4A5A5",
  camel: "#8B7355",
  caramel: "#A8743F",
  charcoal: "#363636",
  "charcoal stripe": "#363636",
  clay: "#A9725A",
  cream: "#E8DFCC",
  forest: "#2D4A3E",
  ivory: "#D4C8BA",
  "matte black": "#1A1A1A",
  natural: "#C4B5A0",
  "natural oak": "#C4A76C",
  oak: "#C4A76C",
  oat: "#D2C3A5",
  olive: "#6B6B47",
  rust: "#B8704D",
  sage: "#7B8B6F",
  "sage green": "#7B8B6F",
  sand: "#C4B5A0",
  "sand stripe": "#C4B5A0",
  slate: "#708090",
  stone: "#A39E93",
  terracotta: "#B8704D",
  walnut: "#5C4033",
  white: "#F5F5F0",
  "white marble": "#F0EDE8",
};

const CSS_COLOR_NAMES = new Set(
  "aliceblue,antiquewhite,aqua,aquamarine,azure,beige,bisque,black,blanchedalmond,blue,blueviolet,brown,burlywood,cadetblue,chartreuse,chocolate,coral,cornflowerblue,cornsilk,crimson,cyan,darkblue,darkcyan,darkgoldenrod,darkgray,darkgreen,darkgrey,darkkhaki,darkmagenta,darkolivegreen,darkorange,darkorchid,darkred,darksalmon,darkseagreen,darkslateblue,darkslategray,darkslategrey,darkturquoise,darkviolet,deeppink,deepskyblue,dimgray,dimgrey,dodgerblue,firebrick,floralwhite,forestgreen,fuchsia,gainsboro,ghostwhite,gold,goldenrod,gray,green,greenyellow,grey,honeydew,hotpink,indianred,indigo,ivory,khaki,lavender,lavenderblush,lawngreen,lemonchiffon,lightblue,lightcoral,lightcyan,lightgoldenrodyellow,lightgray,lightgreen,lightgrey,lightpink,lightsalmon,lightseagreen,lightskyblue,lightslategray,lightslategrey,lightsteelblue,lightyellow,lime,limegreen,linen,magenta,maroon,mediumaquamarine,mediumblue,mediumorchid,mediumpurple,mediumseagreen,mediumslateblue,mediumspringgreen,mediumturquoise,mediumvioletred,midnightblue,mintcream,mistyrose,moccasin,navajowhite,navy,oldlace,olive,olivedrab,orange,orangered,orchid,palegoldenrod,palegreen,paleturquoise,palevioletred,papayawhip,peachpuff,peru,pink,plum,powderblue,purple,rebeccapurple,red,rosybrown,royalblue,saddlebrown,salmon,sandybrown,seagreen,seashell,sienna,silver,skyblue,slateblue,slategray,slategrey,snow,springgreen,steelblue,tan,teal,thistle,tomato,turquoise,violet,wheat,white,whitesmoke,yellow,yellowgreen".split(
    ",",
  ),
);

/** The colour Liquid draws for an option value with no native swatch, or undefined when it has none. */
export function optionValueColor(name: string): string | undefined {
  const key = name.trim().toLowerCase();
  if (OPTION_VALUE_COLORS[key]) return OPTION_VALUE_COLORS[key];
  const cssName = key.replace(/[\s-]/g, "");
  return CSS_COLOR_NAMES.has(cssName) ? cssName : undefined;
}

function hasNativeSwatch(option: { values: ReadonlyArray<{ swatch?: OptionValueSwatch }> }) {
  return option.values.some((value) => value.swatch?.color || value.swatch?.image);
}

/** Swatches only when each value can show a colour or an image; otherwise identical circles would hide the choice. */
export function drawsSwatches(option: {
  name: string;
  values: ReadonlyArray<{ name: string; swatch?: OptionValueSwatch }>;
}): boolean {
  return (
    isSwatchOption(option) &&
    option.values.every(
      (value) => value.swatch?.color || value.swatch?.image || optionValueColor(value.name),
    )
  );
}

/** The colour axis that partitions the gallery and names the selected colour, whatever its values are called. */
export function isColorOption(option: {
  name: string;
  values: ReadonlyArray<{ swatch?: OptionValueSwatch }>;
}): boolean {
  return hasNativeSwatch(option) || /colou?r/i.test(option.name);
}

/**
 * Liquid's snippets/option-swatch-mode.liquid: swatches for an option with a native Shopify swatch, or for one
 * named color/colour whose every value has a colour; every other option draws as text buttons.
 */
export function isSwatchOption(option: {
  name: string;
  values: ReadonlyArray<{ name: string; swatch?: OptionValueSwatch }>;
}): boolean {
  if (hasNativeSwatch(option)) return true;
  return (
    /^colou?r$/i.test(option.name.trim()) &&
    option.values.every((value) => optionValueColor(value.name) !== undefined)
  );
}

// Shopify returns a zero-amount compare-at for undiscounted products; only a real markdown counts.
export function isMarkedDown(
  amount: string,
  compareAtAmount: string | undefined,
): compareAtAmount is string {
  return compareAtAmount !== undefined && Number(compareAtAmount) > Number(amount);
}

// Shopify amounts are decimal strings ("1280.0" and "1280.00"), so they compare as numbers.
export function hasVariablePrice(price: Money, maxPrice: Money | undefined): boolean {
  return maxPrice !== undefined && Number(maxPrice.amount) !== Number(price.amount);
}

export function formatCardPrice(
  price: Money,
  maxPrice?: Money,
  locale: string = shopConfig.localization.locale,
): string {
  const formatted = formatPrice(price, locale);
  return hasVariablePrice(price, maxPrice) ? `From ${formatted}` : formatted;
}

/** A card strikes the compare-at price whenever its sale badge shows, except on a price range, whose variants differ. */
export function showsCardCompareAt(
  price: Money,
  maxPrice: Money | undefined,
  compareAtAmount: string | undefined,
): compareAtAmount is string {
  return !hasVariablePrice(price, maxPrice) && isMarkedDown(price.amount, compareAtAmount);
}

/** Card sale badge text: the saving when one price applies, else "Sale" (a range's variants save different amounts). */
export function saleBadgeLabel(
  price: Money,
  maxPrice: Money | undefined,
  compareAtAmount: string | undefined,
  style: "percentage" | "text",
): string {
  const percent =
    style === "percentage" && !hasVariablePrice(price, maxPrice)
      ? getDiscountPercent(price.amount, compareAtAmount)
      : null;
  return percent === null ? "Sale" : `-${percent}%`;
}

// A markdown under 0.5% rounds to 0, which would render a "0% OFF" badge.
export function getDiscountPercent(
  amount: string,
  compareAtAmount: string | undefined,
): number | null {
  if (!isMarkedDown(amount, compareAtAmount)) return null;
  const compareAt = Number(compareAtAmount);
  const percent = Math.round(((compareAt - Number(amount)) / compareAt) * 100);
  return percent >= 1 ? percent : null;
}

function findColorOption(options: ProductOption[]): ProductOption | undefined {
  return options.find(isColorOption);
}

// Only color partitions the gallery; other option axes share imagery.
export function hasColorImagePartitioning(options: ProductOption[]): boolean {
  const color = findColorOption(options);
  if (!color || color.values.length <= 1) return false;
  return color.values.filter((value) => value.image).length > 1;
}

/** The media shown beside the colour image: every video, embed and model, and the images no colour claims. */
export function getSharedMedia(media: ProductMedia[], options: ProductOption[]): ProductMedia[] {
  const images = media.flatMap((item) => (item.type === "image" ? [item.image] : []));
  const shared = new Set(getSharedImages(images, options).map((image) => image.url));
  return media.filter((item) => item.type !== "image" || shared.has(item.image.url));
}

export function getSharedImages(images: Image[], options: ProductOption[]): Image[] {
  const color = findColorOption(options);
  if (!color) return images;
  const colorUrls = new Set(
    color.values.map((value) => value.image).filter((url): url is string => Boolean(url)),
  );
  if (colorUrls.size === 0) return images;
  const shared = images.filter((image) => !colorUrls.has(image.url));
  return shared.length > 0 ? shared : images;
}

export function getSelectedColor(
  product: ProductDetails,
  selectedOptions: SelectedOptions,
): { image: Image; option: SelectedOption } | undefined {
  const color = findColorOption(product.options);
  if (!color) return undefined;
  const value = color.values.find((v) => v.name === selectedOptions[color.name]);
  if (!value?.image) return undefined;
  return {
    image: product.images.find((image) => image.url === value.image) ?? {
      altText: product.title,
      height: 0,
      url: value.image,
      width: 0,
    },
    option: { name: color.name, value: value.name },
  };
}

export function getSelectedColorImage(
  product: ProductDetails,
  selectedOptions: SelectedOptions,
): Image | undefined {
  return getSelectedColor(product, selectedOptions)?.image;
}

// Sold-out and well-stocked variants show no counter; only a positive count at or under the threshold does.
export function getLowStockQuantity(
  quantities: Record<string, number>,
  variantId: string | undefined,
  threshold: number,
): number | null {
  const quantity = variantId ? quantities[variantId] : undefined;
  return quantity !== undefined && quantity > 0 && quantity <= threshold ? quantity : null;
}

/** Whether any variant would show the low-stock line, so the product needs room for it. */
export function hasLowStockVariant(quantities: Record<string, number>, threshold: number): boolean {
  return Object.keys(quantities).some(
    (variantId) => getLowStockQuantity(quantities, variantId, threshold) !== null,
  );
}

/** Settles with `work`'s value, or `fallback` if it fails or takes longer than `ms`, so a secondary read never holds a page. */
export function withinDeadline<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

interface FbtSources {
  complementary?: FbtProduct[];
  manual?: FbtProduct[];
  related?: FbtProduct[];
}

/** The first source with a companion wins: the merchant's list, then complementary, then related. */
export function pickFbtCompanions(
  sources: FbtSources,
  options: { fallbackToRelated: boolean; limit: number; selfHandle: string },
): FbtCompanions {
  const order: Array<[FbtSource, FbtProduct[] | undefined]> = [
    ["manual", sources.manual],
    ["complementary", sources.complementary],
  ];
  if (options.fallbackToRelated) order.push(["related", sources.related]);
  for (const [source, products] of order) {
    const seen = new Set<string>();
    const eligible = (products ?? []).filter((product) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      // Gift cards need recipient details and plan-only products a plan; neither fits a one-click add.
      return (
        product.handle !== options.selfHandle &&
        !product.isGiftCard &&
        !product.requiresSellingPlan &&
        product.variants.length > 0
      );
    });
    if (eligible.length) return { products: eligible.slice(0, Math.max(0, options.limit)), source };
  }
  return { products: [], source: null };
}

function toFbtSelection(variant: FbtVariant | undefined): SelectedOptions {
  return Object.fromEntries(
    (variant?.selectedOptions ?? []).map(({ name, value }) => [name, value]),
  );
}

export function defaultFbtSelection(product: FbtProduct): SelectedOptions {
  return toFbtSelection(
    product.variants.find((variant) => variant.availableForSale) ?? product.variants[0],
  );
}

export function findFbtVariant(
  product: FbtProduct,
  selected: SelectedOptions,
): FbtVariant | undefined {
  return product.variants.find((variant) =>
    variant.selectedOptions.every((option) => selected[option.name] === option.value),
  );
}

// A value with no variant for the other picks jumps to its closest loaded variant, preferring one for sale.
export function selectFbtOption(
  product: FbtProduct,
  selected: SelectedOptions,
  name: string,
  value: string,
): SelectedOptions {
  const next = { ...selected, [name]: value };
  if (findFbtVariant(product, next)) return next;
  const matches = product.variants.filter((variant) =>
    variant.selectedOptions.some((option) => option.name === name && option.value === value),
  );
  const fallback = matches.find((variant) => variant.availableForSale) ?? matches[0];
  return fallback ? toFbtSelection(fallback) : next;
}

/** One cart line each, anchor first, so the whole set goes to the cart in a single request. */
export function buildFbtLines(
  anchorId: string,
  companions: ReadonlyArray<Pick<FbtVariant, "id"> & { quantity?: number }>,
): Array<{ merchandiseId: string; quantity: number }> {
  return [
    { merchandiseId: anchorId, quantity: 1 },
    ...companions.map((variant) => ({
      merchandiseId: variant.id,
      quantity: variant.quantity ?? 1,
    })),
  ];
}

/** Liquid's FBT quantity stepper stops at 10. */
export const FBT_MAX_QUANTITY = 10;

/** What "Add all" puts in the cart: every unit counted, the anchor's one included; no total without its price. */
export function fbtSummary(
  anchorPrice: Money | undefined,
  items: ReadonlyArray<{ price: Money; quantity: number }>,
): { count: number; total: Money | null } {
  const count = 1 + items.reduce((sum, item) => sum + item.quantity, 0);
  if (!anchorPrice) return { count, total: null };
  const units = items.flatMap((item) => Array.from({ length: item.quantity }, () => item.price));
  return { count, total: sumMoney([anchorPrice, ...units]) };
}

/**
 * A companion's options for the product page's pickers, every option with a value as Liquid's options_with_values;
 * picking a value selects in place, never navigates.
 */
export function fbtOptionGroups(
  product: FbtProduct,
  selected: SelectedOptions,
): OptionGroupState[] {
  const [first] = product.options;
  const hasOnlyDefaultVariant =
    product.options.length === 1 &&
    first?.values.length === 1 &&
    first.values[0] === "Default Title";
  if (hasOnlyDefaultVariant) return [];
  return product.options
    .filter((option) => option.values.length > 0)
    .map((option) => ({
      name: option.name,
      values: option.values.map((value) => {
        const next = selectFbtOption(product, selected, option.name, value);
        return {
          available: Boolean(findFbtVariant(product, next)?.availableForSale),
          crossProduct: false,
          exists: true,
          href: buildProductUrl(product.handle, toSelectedOptionList(next)),
          name: value,
          selected: selected[option.name] === value,
          swatch: option.swatches[value],
        };
      }),
    }));
}

// DM Sans 500 advances in 1/1000 em for U+0020 to U+007E; other body fonts and characters are estimated with them.
const BODY_FONT_ADVANCES = [
  256, 269, 315, 820, 588, 822, 749, 171, 383, 383, 490, 559, 202, 552, 215, 403, 690, 328, 576,
  595, 621, 613, 630, 535, 616, 630, 219, 243, 559, 559, 559, 529, 1018, 678, 614, 723, 694, 571,
  542, 764, 691, 246, 514, 606, 537, 855, 703, 777, 591, 777, 605, 588, 572, 664, 681, 984, 624,
  597, 553, 334, 403, 334, 639, 680, 220, 557, 635, 583, 636, 579, 350, 570, 589, 251, 253, 527,
  237, 907, 588, 598, 635, 636, 382, 511, 405, 587, 539, 781, 520, 571, 468, 441, 246, 441, 559,
];
const OTHER_ADVANCES: Record<string, number> = { "×": 559, "–": 677, "—": 887 };
const UNKNOWN_ADVANCE = 640;

/** The width a single line of text takes in the body font, letter spacing (in em) included. */
export function estimateTextWidth(text: string, fontSize: number, tracking = 0): number {
  let advance = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    advance +=
      (code >= 32 && code < 127 ? BODY_FONT_ADVANCES[code - 32] : OTHER_ADVANCES[character]) ??
      UNKNOWN_ADVANCE;
  }
  return (advance / 1000 + tracking * [...text].length) * fontSize;
}

/** The card pickers' sizes in px: 130px cards on phones, 160px from 768px. */
export const FBT_OPTION_GEOMETRY: Record<"md" | "phone", FbtOptionGeometry> = {
  md: {
    cardWidth: 160,
    label: { fontSize: 12, tracking: 0.04 },
    pill: { fontSize: 12, gap: 4, inset: 10, minWidth: 28 },
    swatch: { gap: 8, size: 22 },
  },
  phone: {
    cardWidth: 130,
    label: { fontSize: 9, tracking: 0.04 },
    pill: { fontSize: 12, gap: 3, inset: 10, minWidth: 24 },
    swatch: { gap: 5, size: 24 },
  },
};

/**
 * Whether a card's options fit the footprint Liquid holds for them, one group's label over one row of values;
 * Liquid measures the painted groups, this estimates them so the server paints the same choice.
 */
export function fbtOptionsFit(
  groups: ReadonlyArray<{
    name: string;
    values: ReadonlyArray<{ name: string; swatch?: OptionValueSwatch }>;
  }>,
  geometry: FbtOptionGeometry,
): boolean {
  const [group] = groups;
  if (!group || groups.length > 1) return false;
  const { cardWidth, label, pill, swatch } = geometry;
  const labelWidth = estimateTextWidth(
    `${group.name}:`.toUpperCase(),
    label.fontSize,
    label.tracking,
  );
  if (labelWidth > cardWidth) return false;
  const count = group.values.length;
  const rowWidth = drawsSwatches(group)
    ? count * swatch.size + (count - 1) * swatch.gap
    : group.values.reduce(
        (sum, value) =>
          sum + Math.max(pill.minWidth, estimateTextWidth(value.name, pill.fontSize) + pill.inset),
        (count - 1) * pill.gap,
      );
  return rowWidth <= cardWidth;
}

/** Liquid draws the option as its size group, and only that group carries the Size Guide link. */
export function isSizeOption(option: { name: string }): boolean {
  return option.name.trim().toLowerCase() === "size";
}

/** The note under the price, worded as Liquid's product price block words it. */
export function taxNote({
  taxable,
  taxesIncluded,
}: {
  taxable: boolean | undefined;
  taxesIncluded: boolean;
}): string {
  if (taxable === false) return "Shipping calculated at checkout.";
  return taxesIncluded
    ? "Tax included."
    : "Tax excluded. Shipping and taxes calculated at checkout.";
}

/** The share intents the Corbel demo's product share block enables, in its order; Copy Link sits between WhatsApp and Email. */
export function productShareLinks({
  imageUrl,
  title,
  url,
}: {
  imageUrl?: string;
  title: string;
  url: string;
}): ProductShareLink[] {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const media = imageUrl ? `&media=${encodeURIComponent(imageUrl)}` : "";
  return [
    {
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      label: "Facebook",
      network: "facebook",
    },
    { href: `https://x.com/intent/post?url=${u}&text=${t}`, label: "X", network: "x" },
    {
      href: `https://pinterest.com/pin/create/button/?url=${u}&description=${t}${media}`,
      label: "Pin It",
      network: "pinterest",
    },
    {
      href: `https://wa.me/?text=${t}%20${u}`,
      label: "WhatsApp",
      network: "whatsapp",
    },
    { href: `mailto:?subject=${t}&body=${u}`, label: "Email", network: "email" },
  ];
}

/** A stored view's price only in the market it was read in; another market's price would be stale. */
export function recentlyViewedPrice(
  product: Pick<RecentlyViewedProduct, "country" | "price">,
  country: CommerceLocale["country"],
): Money | null {
  return product.country === country ? product.price : null;
}
