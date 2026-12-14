import { gql } from "@shopify/hydrogen";

import { createMissingDocumentCheck, documentHandle } from "@/lib/shopify/routing/request";

const PAGE_EXISTS_QUERY = gql(/* GraphQL */ `
  query PageExists($handle: String!) {
    page(handle: $handle) {
      id
    }
  }
`);

const PAGE_PATH = /^\/pages\/([^/.]+)\/?$/;

export function shopifyPageDocumentHandle(request: Request): string | null {
  return documentHandle(request, PAGE_PATH);
}

export const isMissingShopifyPage = createMissingDocumentCheck({
  exists: async (handle, storefrontClient) => {
    const result = await storefrontClient.graphql(PAGE_EXISTS_QUERY, { variables: { handle } });
    return result.errors || !result.data ? null : result.data.page !== null;
  },
  path: PAGE_PATH,
});
