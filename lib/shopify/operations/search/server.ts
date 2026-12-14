import { gql } from "@shopify/hydrogen";

import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { htmlToText, summarizeText } from "@/lib/content";
import type { SearchContentPage, SearchContentResult, SearchContentType } from "@/lib/search/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT } from "@/lib/shopify/fragments/blogs";
import { storefront } from "@/lib/shopify/storefront/server";
import { transformArticle } from "@/lib/shopify/transforms/blogs";

const SEARCH_CONTENT_QUERY = gql(
  `#graphql
  query searchContent($query: String!, $first: Int!, $after: String, $types: [SearchType!], $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    search(query: $query, first: $first, after: $after, types: $types) {
      totalCount
      pageInfo {
        endCursor
        hasNextPage
      }
      nodes {
        __typename
        ... on Article {
          id
          ...ArticleSummaryFields
          blog {
            ...BlogFields
          }
        }
        ... on Page {
          id
          handle
          title
          body
        }
      }
    }
  }
`,
  [ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT],
);

const SHOPIFY_TYPES: Record<SearchContentType, "ARTICLE" | "PAGE"> = {
  article: "ARTICLE",
  page: "PAGE",
};

/** Pages and articles matching a search term, in Shopify's relevance order. */
export async function fetchSearchContent({
  after,
  first = 24,
  locale = shopConfig.localization,
  query,
  types,
  withProducts = false,
}: {
  /** Cursor from the previous page's `nextCursor`. */
  after?: string;
  first?: number;
  locale?: CommerceLocale;
  query: string;
  types: SearchContentType[];
  /**
   * Search products too and keep only the pages and articles: Shopify then returns at most two of them, on the first
   * page only, the ones Liquid's All tab (`search.results`) lists.
   */
  withProducts?: boolean;
}): Promise<SearchContentPage> {
  if (!query.trim() || types.length === 0) return { nextCursor: null, results: [], total: 0 };
  const searchTypes: ("ARTICLE" | "PAGE" | "PRODUCT")[] = types.map((type) => SHOPIFY_TYPES[type]);
  if (withProducts) searchTypes.push("PRODUCT");
  const response = await storefront.request(SEARCH_CONTENT_QUERY, {
    locale,
    variables: { after, first, query, types: searchTypes },
  });
  assertStorefrontOk(response, "searchContent");
  const { nodes, pageInfo, totalCount } = response.data.search;
  const results = nodes.flatMap((node): SearchContentResult[] => {
    if (node.__typename === "Article") {
      return [
        {
          excerpt: node.excerpt ?? "",
          href: `/blogs/${node.blog.handle}/${node.handle}`,
          id: node.id,
          image: node.image
            ? {
                altText: node.image.altText ?? node.title,
                height: node.image.height ?? 0,
                url: node.image.url,
                width: node.image.width ?? 0,
              }
            : null,
          title: node.title,
          type: "article",
          article: transformArticle(node, node.blog),
        },
      ];
    }
    if (node.__typename === "Page") {
      return [
        {
          // bodySummary runs blocks together ("beautifullyEvery"); a space per tag keeps words apart.
          excerpt: summarizeText(htmlToText(node.body), 240),
          href: `/pages/${node.handle}`,
          id: node.id,
          image: null,
          title: node.title,
          type: "page",
        },
      ];
    }
    return [];
  });
  // With products, Shopify's count and cursor cover the products too; the content is only what this page returned.
  if (withProducts) return { nextCursor: null, results, total: results.length };
  return {
    nextCursor: pageInfo.hasNextPage ? pageInfo.endCursor : null,
    results,
    total: totalCount,
  };
}
