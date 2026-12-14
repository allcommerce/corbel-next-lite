import { gql } from "@shopify/hydrogen";

export const MENU_ITEM_FIELDS_FRAGMENT = gql(`#graphql
  fragment MenuItemFields on MenuItem {
    id
    resource {
      __typename
      ... on Collection {
        image {
          altText
          height
          url
          width
        }
      }
    }
    title
    url
  }
`);
