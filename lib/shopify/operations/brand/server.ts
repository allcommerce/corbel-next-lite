import { gql } from "@shopify/hydrogen";

import type { ShopBrand } from "@/lib/brand/types";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { storefront } from "@/lib/shopify/storefront/server";

const GET_SHOP_BRAND_QUERY = gql(`#graphql
  query getShopBrand($country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    shop {
      name
      brand {
        logo {
          image {
            altText
            height
            url
            width
          }
        }
      }
    }
  }
`);

export async function fetchShopBrand({
  locale = shopConfig.localization,
}: { locale?: CommerceLocale } = {}): Promise<ShopBrand> {
  const response = await storefront.request(GET_SHOP_BRAND_QUERY, { locale });
  assertStorefrontOk(response, "getShopBrand");
  const image = response.data.shop.brand?.logo?.image;
  return {
    logo: image
      ? {
          altText: image.altText || response.data.shop.name,
          height: image.height ?? 0,
          url: image.url,
          width: image.width ?? 0,
        }
      : null,
  };
}
