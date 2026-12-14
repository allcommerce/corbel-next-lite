import { gql } from "@shopify/hydrogen";

import { createMissingDocumentCheck } from "@/lib/shopify/routing/request";

const PRODUCT_EXISTS_QUERY = gql(/* GraphQL */ `
  query ProductExists($handle: String!) {
    product(handle: $handle) {
      id
    }
  }
`);

export const isMissingProduct = createMissingDocumentCheck({
  exists: async (handle, storefrontClient) => {
    const result = await storefrontClient.graphql(PRODUCT_EXISTS_QUERY, { variables: { handle } });
    return result.errors || !result.data ? null : result.data.product !== null;
  },
  path: /^\/products\/([^/.]+)\/?$/,
});
