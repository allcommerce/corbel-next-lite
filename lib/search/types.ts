import type { BlogArticle } from "@/lib/blog/types";
import type { Image } from "@/lib/media/types";
import type { Money } from "@/lib/money/types";
import type { ProductCard } from "@/lib/product/types";

export interface PredictiveSearchProduct {
  featuredImage: Image | null;
  handle: string;
  id: string;
  price: Money;
  /** The variants cost different amounts, so the price reads "From …". */
  priceVaries: boolean;
  title: string;
}

/** A collection, page or article suggestion: a title and where it links. */
export interface PredictiveSearchLink {
  href: string;
  id: string;
  /** Articles only: ISO publication date, shown beside the title. */
  publishedAt?: string;
  title: string;
}

export interface SearchSuggestion {
  styledText: string;
  text: string;
}

export interface PredictiveSearchResult {
  articles: PredictiveSearchLink[];
  collections: PredictiveSearchLink[];
  pages: PredictiveSearchLink[];
  products: PredictiveSearchProduct[];
  queries: SearchSuggestion[];
}

export type SearchContentType = "article" | "page";

/** A page or article on the search results page. */
export interface SearchContentResult {
  /** An article result's blog card data, for the same card the blog lists it with. */
  article?: BlogArticle;
  excerpt: string;
  href: string;
  id: string;
  image: Image | null;
  title: string;
  type: SearchContentType;
}

export interface SearchContentPage {
  /** Cursor for the next page; null on the last one. */
  nextCursor: string | null;
  results: SearchContentResult[];
  /** Matches across every page of results, as Shopify counts them. */
  total: number;
}

/** One page of the All tab's single list: its products, then its pages and articles. */
export interface SearchAllPage {
  content: SearchContentResult[];
  page: number;
  pages: number;
  products: ProductCard[];
  /** Products, pages and articles across every page. */
  total: number;
}

/** Search results tabs, as in the Liquid theme; "all" pages products, then pages and articles, in one list. */
export const SEARCH_TABS = ["all", "product", "page", "article"] as const;

export type SearchTab = (typeof SEARCH_TABS)[number];
