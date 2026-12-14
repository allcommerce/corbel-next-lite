import type {
  SECTION_CHILD_METAOBJECT_FRAGMENT,
  SECTION_MEDIA_REFERENCE_FRAGMENT,
  SECTION_METAOBJECT_FRAGMENT,
  SECTION_PAGE_FRAGMENT,
} from "@/lib/shopify/fragments/sections";
import type { ResultOf } from "@/lib/shopify/types";

export type ShopifySectionPage = ResultOf<typeof SECTION_PAGE_FRAGMENT>;
export type ShopifySectionMetaobject = ResultOf<typeof SECTION_METAOBJECT_FRAGMENT>;
export type ShopifySectionField = ShopifySectionMetaobject["fields"][number];
export type ShopifySectionChildMetaobject = ResultOf<typeof SECTION_CHILD_METAOBJECT_FRAGMENT>;
// Sections and their children share the field helpers; only section fields select `references`.
export type ShopifyMetaobject = ShopifySectionMetaobject | ShopifySectionChildMetaobject;
export type ShopifyMetaobjectField = ShopifyMetaobject["fields"][number];
export type ShopifySectionMediaReference = ResultOf<typeof SECTION_MEDIA_REFERENCE_FRAGMENT>;
export type ShopifySectionImage = NonNullable<
  Extract<ShopifySectionMediaReference, { __typename: "MediaImage" }>["image"]
>;
