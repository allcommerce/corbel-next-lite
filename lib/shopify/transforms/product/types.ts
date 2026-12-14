import type {
  FBT_PRODUCT_FRAGMENT,
  FILTERABLE_PRODUCT_CARD_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
  PRODUCT_FRAGMENT,
  PRODUCT_WITH_VARIANTS_FRAGMENT,
} from "@/lib/shopify/fragments/product";
import type { TAXONOMY_CATEGORY_FRAGMENT } from "@/lib/shopify/fragments/taxonomy";
import type { PRODUCT_VARIANT_FRAGMENT } from "@/lib/shopify/fragments/variant";
import type { ResultOf } from "@/lib/shopify/types";

export type ShopifyVariant = ResultOf<typeof PRODUCT_VARIANT_FRAGMENT>;
export type ShopifyImage = NonNullable<ShopifyVariant["image"]>;
export type ShopifyCategory = ResultOf<typeof TAXONOMY_CATEGORY_FRAGMENT>;
export type ShopifyFbtProduct = ResultOf<typeof FBT_PRODUCT_FRAGMENT>;

type ShopifyBaseProduct = ResultOf<typeof PRODUCT_FRAGMENT>;
// The variant list is an optional selection layered on ProductFields.
export type ShopifyProduct = ShopifyBaseProduct & {
  variants?: ResultOf<typeof PRODUCT_WITH_VARIANTS_FRAGMENT>["variants"];
};
export type ShopifyOption = ShopifyProduct["options"][number];
export type ShopifyOptionValueSwatch = ShopifyOption["optionValues"][number]["swatch"];
export type ShopifyMediaNode = ShopifyProduct["media"]["edges"][number]["node"];

type ShopifyBaseProductCard = ResultOf<typeof PRODUCT_CARD_FRAGMENT>;
type ShopifyFilterableProductCard = ResultOf<typeof FILTERABLE_PRODUCT_CARD_FRAGMENT>;
// Every card query selects option swatches; only filterable queries add each value's first variant.
export type ShopifyFilterableOptionValue =
  ShopifyFilterableProductCard["options"][number]["optionValues"][number];
export type ShopifyProductCard = Omit<ShopifyBaseProductCard, "options"> & {
  options?: ShopifyBaseProductCard["options"] | ShopifyFilterableProductCard["options"];
};
