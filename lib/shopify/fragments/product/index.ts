import { gql } from "@shopify/hydrogen";

import { TAXONOMY_CATEGORY_FRAGMENT } from "@/lib/shopify/fragments/taxonomy";
import { PRODUCT_VARIANT_FRAGMENT } from "@/lib/shopify/fragments/variant";

// Money and Image selections are inlined so diamond-shaped fragment composition never emits one leaf fragment twice.

export const FBT_PRODUCT_FRAGMENT = gql(
  `#graphql
  fragment FbtProductFields on Product {
    id
    title
    handle
    availableForSale
    isGiftCard
    requiresSellingPlan
    featuredImage {
      url
      altText
      width
      height
    }
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
      }
    }
    variants(first: 20) {
      nodes {
        id
        title
        availableForSale
        price {
          amount
          currencyCode
        }
        image {
          url
          altText
          width
          height
        }
        selectedOptions {
          name
          value
        }
        requiresComponents
        # One node is enough to tell a fixed bundle from one the shopper must build
        components(first: 1) {
          nodes {
            quantity
          }
        }
      }
    }
  }
`,
);

export const PRODUCT_FRAGMENT = gql(
  `#graphql
  fragment ProductFields on Product {
    id
    title
    handle
    description
    descriptionHtml
    details: metafields(
      identifiers: [
        { namespace: "product", key: "materials" }
        { namespace: "product", key: "dimensions" }
        { namespace: "product", key: "care" }
        { namespace: "product", key: "shipping" }
      ]
    ) {
      key
      value
    }
    highlights: metafield(namespace: "product", key: "highlights") {
      value
    }
    vendor
    updatedAt
    availableForSale
    isGiftCard
    featuredImage {
      url
        altText
        width
        height
    }
    media(first: 10) {
      edges {
        node {
          __typename
          id
          alt
          ... on MediaImage {
            image {
              url
        altText
        width
        height
            }
          }
          ... on ExternalVideo {
            embedUrl
            host
            previewImage {
              url
        altText
        width
        height
            }
          }
          ... on Model3d {
            previewImage {
              url
        altText
        width
        height
            }
            sources {
              url
              mimeType
            }
          }
          ... on Video {
            previewImage {
              url
        altText
        width
        height
            }
            sources {
              url
              mimeType
              width
              height
            }
          }
        }
      }
    }
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    encodedVariantExistence
    encodedVariantAvailability
    variantsCount {
      count
    }
    selectedOrFirstAvailableVariant {
      ...ProductVariantFields
    }
    options {
      id
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
        firstSelectableVariant {
          ...ProductVariantFields
        }
      }
    }
    adjacentVariants {
      ...ProductVariantFields
    }
    seo {
      title
      description
    }
    category {
      ...TaxonomyCategoryFields
    }
  }
`,
  [PRODUCT_VARIANT_FRAGMENT, TAXONOMY_CATEGORY_FRAGMENT],
);

export const PRODUCT_WITH_VARIANTS_FRAGMENT = gql(
  `#graphql
  fragment ProductWithVariantsFields on Product {
    ...ProductFields
    # 250 is the Storefront API's page-size maximum; variantsComplete reports a longer list.
    variants(first: 250) {
      pageInfo {
        hasNextPage
      }
      edges {
        node {
          ...ProductVariantFields
        }
      }
    }
  }
`,
  [PRODUCT_FRAGMENT],
);

// Card fields refresh listings only when their Shopify Events paths are in PRODUCT_CARD_FIELDS in lib/cache-tags/server.ts.
export const PRODUCT_CARD_FRAGMENT = gql(
  `#graphql
  fragment ProductCardFields on Product {
    id
    title
    handle
    publishedAt
    tags
    vendor
    availableForSale
    isGiftCard
    featuredImage {
      url
        altText
        width
        height
    }
    images(first: 2) {
      nodes {
        url
        altText
        width
        height
      }
    }
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    selectedOrFirstAvailableVariant {
      selectedOptions {
        name
        value
      }
    }
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
      }
    }
  }
`,
);

export const FILTERABLE_PRODUCT_CARD_FRAGMENT = gql(
  `#graphql
  fragment FilterableProductCardFields on Product {
    ...ProductCardFields
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
        firstSelectableVariant {
          image {
            url
        altText
        width
        height
          }
          selectedOptions {
            name
            value
          }
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);
