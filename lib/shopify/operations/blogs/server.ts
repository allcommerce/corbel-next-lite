import { gql } from "@shopify/hydrogen";

import type { Blog, BlogArticle } from "@/lib/blog/types";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT } from "@/lib/shopify/fragments/blogs";
import { sanitizeShopifyHtml } from "@/lib/shopify/html/server";
import { storefront } from "@/lib/shopify/storefront/server";
import { transformArticle } from "@/lib/shopify/transforms/blogs";

const GET_BLOG_QUERY = gql(
  `#graphql
  query getBlog($handle: String!, $first: Int!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    blog(handle: $handle) {
      ...BlogFields
      articles(first: $first, sortKey: PUBLISHED_AT, reverse: true) {
        nodes {
          ...ArticleSummaryFields
        }
      }
    }
  }
`,
  [ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT],
);

const GET_BLOG_ARTICLES_PAGE_QUERY = gql(
  `#graphql
  query getBlogArticlesPage($handle: String!, $after: String, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    blog(handle: $handle) {
      ...BlogFields
      articles(first: 250, after: $after, sortKey: PUBLISHED_AT, reverse: true) {
        nodes {
          ...ArticleSummaryFields
        }
        pageInfo {
          endCursor
          hasNextPage
        }
      }
    }
  }
`,
  [ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT],
);

const GET_BLOG_ARTICLE_QUERY = gql(
  `#graphql
  query getBlogArticle($blogHandle: String!, $articleHandle: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    blog(handle: $blogHandle) {
      ...BlogFields
      articleByHandle(handle: $articleHandle) {
        ...ArticleSummaryFields
        contentHtml
        seo {
          description
          title
        }
      }
    }
  }
`,
  [ARTICLE_SUMMARY_FRAGMENT, BLOG_FRAGMENT],
);

export async function fetchBlog({
  handle,
  limit = 50,
  locale = shopConfig.localization,
}: {
  handle: string;
  limit?: number;
  locale?: CommerceLocale;
}): Promise<Blog | undefined> {
  const response = await storefront.request(GET_BLOG_QUERY, {
    locale,
    variables: { first: limit, handle },
  });
  assertStorefrontOk(response, "getBlog");

  const blog = response.data.blog;
  if (!blog) return undefined;

  return {
    articles: blog.articles.nodes.map((article) => transformArticle(article, blog)),
    handle: blog.handle,
    seo: {
      description: blog.seo?.description ?? "",
      title: blog.seo?.title ?? blog.title,
    },
    title: blog.title,
  };
}

export async function fetchBlogArticle({
  articleHandle,
  blogHandle,
  locale = shopConfig.localization,
}: {
  articleHandle: string;
  blogHandle: string;
  locale?: CommerceLocale;
}): Promise<BlogArticle | undefined> {
  const response = await storefront.request(GET_BLOG_ARTICLE_QUERY, {
    locale,
    variables: { articleHandle, blogHandle },
  });
  assertStorefrontOk(response, "getBlogArticle");

  const blog = response.data.blog;
  if (!blog?.articleByHandle) return undefined;

  const article = transformArticle(blog.articleByHandle, blog);
  return { ...article, body: article.body && sanitizeShopifyHtml(article.body) };
}

// Tag handles ("material-stories") are not Storefront search terms, so tagged listings filter the full list.
const MAX_ARTICLE_PAGES = 20;

async function fetchBlogArticlesPage(handle: string, after: string | null, locale: CommerceLocale) {
  const response = await storefront.request(GET_BLOG_ARTICLES_PAGE_QUERY, {
    locale,
    variables: { after, handle },
  });
  assertStorefrontOk(response, "getBlogArticlesPage");
  return response.data.blog;
}

/** The blog with every article (up to 20 pages of 250), newest first. */
export async function fetchBlogWithAllArticles({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<Blog | undefined> {
  const first = await fetchBlogArticlesPage(handle, null, locale);
  if (!first) return undefined;

  const articles = first.articles.nodes.map((article) => transformArticle(article, first));
  let pageInfo = first.articles.pageInfo;
  for (
    let page = 1;
    page < MAX_ARTICLE_PAGES && pageInfo.hasNextPage && pageInfo.endCursor;
    page++
  ) {
    const next = await fetchBlogArticlesPage(handle, pageInfo.endCursor, locale);
    if (!next) break;
    articles.push(...next.articles.nodes.map((article) => transformArticle(article, next)));
    pageInfo = next.articles.pageInfo;
  }

  return {
    articles,
    handle: first.handle,
    seo: { description: first.seo?.description ?? "", title: first.seo?.title ?? first.title },
    title: first.title,
  };
}
