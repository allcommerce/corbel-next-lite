import { gql } from "@shopify/hydrogen";

// Money and Image selections are inlined so diamond-shaped fragment composition never emits one leaf fragment twice.

export const PRODUCT_VARIANT_FRAGMENT = gql(
  `#graphql
  fragment ProductVariantFields on ProductVariant {
    id
    title
    availableForSale
    sku
    taxable
    price {
      amount
        currencyCode
    }
    compareAtPrice {
      amount
        currencyCode
    }
    selectedOptions {
      name
      value
    }
    image {
      url
        altText
        width
        height
    }
    product {
      handle
      requiresSellingPlan
      title
    }
    requiresComponents
    # One node is enough to tell a fixed bundle from one the shopper must build
    components(first: 1) {
      nodes {
        quantity
      }
    }
  }
`,
);
