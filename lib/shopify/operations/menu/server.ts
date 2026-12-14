import { gql } from "@shopify/hydrogen";

import type { CommerceLocale } from "@/lib/config/types";
import type { MenuItem } from "@/lib/menu/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { MENU_ITEM_FIELDS_FRAGMENT } from "@/lib/shopify/fragments/menu";
import { storefront } from "@/lib/shopify/storefront/server";
import { transformMenuItems } from "@/lib/shopify/transforms/menu";

const GET_MENU_QUERY = gql(
  `#graphql
  query getMenu($handle: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    shop {
      primaryDomain {
        url
      }
    }
    menu(handle: $handle) {
      items {
        ...MenuItemFields
        items {
          ...MenuItemFields
          items {
            ...MenuItemFields
          }
        }
      }
    }
  }
`,
  [MENU_ITEM_FIELDS_FRAGMENT],
);

export async function fetchMenu({
  handle,
  locale,
}: {
  handle: string;
  locale: CommerceLocale;
}): Promise<MenuItem[] | null> {
  const response = await storefront.request(GET_MENU_QUERY, { locale, variables: { handle } });
  assertStorefrontOk(response, "getMenu");

  const menu = response.data.menu;
  if (!menu || menu.items.length === 0) return null;

  const internalHosts = [
    process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN ?? "",
    new URL(response.data.shop.primaryDomain.url).hostname,
  ];
  return transformMenuItems(menu.items, internalHosts);
}
