import { gql } from "@shopify/hydrogen";

import type { CommerceLocale } from "@/lib/config/types";
import type { PaymentMethod } from "@/lib/payments/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { PAYMENT_SETTINGS_FRAGMENT } from "@/lib/shopify/fragments/payments";
import { storefront } from "@/lib/shopify/storefront/server";
import { transformPaymentMethods } from "@/lib/shopify/transforms/payments";

const GET_PAYMENT_SETTINGS_QUERY = gql(
  `#graphql
  query getPaymentSettings($country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    shop {
      paymentSettings {
        ...PaymentSettingsFields
      }
    }
  }
`,
  [PAYMENT_SETTINGS_FRAGMENT],
);

export async function fetchPaymentMethods({
  locale,
}: {
  locale: CommerceLocale;
}): Promise<PaymentMethod[]> {
  const response = await storefront.request(GET_PAYMENT_SETTINGS_QUERY, { locale });
  assertStorefrontOk(response, "getPaymentSettings");
  return transformPaymentMethods(response.data.shop.paymentSettings);
}
