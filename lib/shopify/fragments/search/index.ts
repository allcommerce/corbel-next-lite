import { gql } from "@shopify/hydrogen";

export const PREDICTIVE_SEARCH_PRODUCT_FRAGMENT = gql(/* GraphQL */ `
  fragment PredictiveSearchProductFragment on Product {
    featuredImage {
      altText
      height
      url
      width
    }
    priceRange {
      maxVariantPrice {
        amount
        currencyCode
      }
      minVariantPrice {
        amount
        currencyCode
      }
    }
  }
`);

export const PREDICTIVE_SEARCH_ARTICLE_FRAGMENT = gql(/* GraphQL */ `
  fragment PredictiveSearchArticleFragment on Article {
    publishedAt
  }
`);

export const PREDICTIVE_SEARCH_QUERY_FRAGMENT = gql(/* GraphQL */ `
  fragment PredictiveSearchQueryFragment on SearchQuerySuggestion {
    styledText
    text
  }
`);
