import { gql } from "@shopify/hydrogen";

export const SECTION_MEDIA_REFERENCE_FRAGMENT = gql(`#graphql
  fragment SectionMediaReference on MetafieldReference {
    __typename
    ... on Collection {
      handle
      id
    }
    ... on Product {
      featuredImage {
        altText
        height
        url
        width
      }
      handle
      id
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      title
    }
    ... on MediaImage {
      image {
        altText
        height
        url
        width
      }
    }
    ... on Video {
      previewImage {
        altText
        height
        url
        width
      }
      sources {
        mimeType
        url
      }
    }
  }
`);

export const SECTION_CHILD_METAOBJECT_FRAGMENT = gql(
  `#graphql
  fragment SectionChildMetaobject on Metaobject {
    handle
    id
    type
    fields {
      key
      value
      reference {
        ...SectionMediaReference
      }
    }
  }
`,
  [SECTION_MEDIA_REFERENCE_FRAGMENT],
);

/** Most child metaobjects a section list can hold; definitions cap list fields at this size. */
export const SECTION_CHILD_LIMIT = 100;

export const SECTION_METAOBJECT_FRAGMENT = gql(
  `#graphql
  fragment SectionMetaobject on Metaobject {
    handle
    id
    type
    fields {
      key
      value
      reference {
        ...SectionMediaReference
      }
      # Child lists are capped at SECTION_CHILD_LIMIT by their definitions, so one page holds them all.
      references(first: 100) {
        nodes {
          ... on Collection {
            __typename
            handle
            title
            image {
              altText
              height
              url
              width
            }
            # Storefront has no products count: collectionProductsCount counts the ids.
            products(first: 250) {
              nodes {
                id
              }
              pageInfo {
                hasNextPage
              }
              filters {
                id
                values {
                  count
                }
              }
            }
          }
          ...SectionChildMetaobject
        }
      }
    }
  }
`,
  [SECTION_CHILD_METAOBJECT_FRAGMENT],
);

// Two levels of references: page → section metaobjects → child metaobjects (slides, cards).
export const SECTION_PAGE_FRAGMENT = gql(
  `#graphql
  fragment SectionPage on Metaobject {
    handle
    sections: field(key: "sections") {
      references(first: 30) {
        nodes {
          ...SectionMetaobject
        }
      }
    }
  }
`,
  [SECTION_METAOBJECT_FRAGMENT],
);
