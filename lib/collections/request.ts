import { gql } from "@shopify/hydrogen";

import { isHiddenCollection } from "@/lib/collections";
import { createMissingDocumentCheck } from "@/lib/shopify/routing/request";

const COLLECTION_EXISTS_QUERY = gql(/* GraphQL */ `
  query CollectionExists($handle: String!) {
    collection(handle: $handle) {
      id
    }
  }
`);

export const isMissingCollection = createMissingDocumentCheck({
  exists: async (handle, storefrontClient) => {
    if (isHiddenCollection(handle)) return false;
    const result = await storefrontClient.graphql(COLLECTION_EXISTS_QUERY, {
      variables: { handle },
    });
    return result.errors || !result.data ? null : result.data.collection !== null;
  },
  path: /^\/collections\/([^/.]+)\/?$/,
  // `/collections/all` is this app's own route; Shopify has no collection with that handle.
  skip: ["all"],
});
