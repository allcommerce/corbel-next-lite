import { gql } from "@shopify/hydrogen";

import { createMissingDocumentCheck } from "@/lib/shopify/routing/request";

const BLOG_EXISTS_QUERY = gql(/* GraphQL */ `
  query BlogExists($handle: String!) {
    blog(handle: $handle) {
      id
    }
  }
`);

const ARTICLE_EXISTS_QUERY = gql(/* GraphQL */ `
  query BlogArticleExists($blogHandle: String!, $articleHandle: String!) {
    blog(handle: $blogHandle) {
      articleByHandle(handle: $articleHandle) {
        id
      }
    }
  }
`);

/** A blog or its tag listing; the article page waits on a fetch whose 404 comes after the 200 shell on a cold cache. */
export const isMissingBlog = createMissingDocumentCheck({
  exists: async (handle, storefrontClient) => {
    const result = await storefrontClient.graphql(BLOG_EXISTS_QUERY, { variables: { handle } });
    return result.errors || !result.data ? null : result.data.blog !== null;
  },
  path: /^\/blogs\/([^/.]+)(?:\/tagged\/[^/.]+)?\/?$/,
});

export const isMissingBlogArticle = createMissingDocumentCheck({
  exists: async (handles, storefrontClient) => {
    const [blogHandle, articleHandle] = handles.split("/");
    const result = await storefrontClient.graphql(ARTICLE_EXISTS_QUERY, {
      variables: { articleHandle, blogHandle },
    });
    return result.errors || !result.data ? null : !!result.data.blog?.articleByHandle;
  },
  // Both handles in one key, so the memo tells articles of different blogs apart.
  path: /^\/blogs\/([^/.]+\/[^/.]+)\/?$/,
});
