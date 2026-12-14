import { gql } from "@shopify/hydrogen";

export const PAYMENT_SETTINGS_FRAGMENT = gql(`#graphql
  fragment PaymentSettingsFields on PaymentSettings {
    acceptedCardBrands
    supportedDigitalWallets
  }
`);
