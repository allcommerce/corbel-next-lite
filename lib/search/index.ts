import { formatCount } from "@/lib/content";
import type { Facets } from "@/lib/filters/types";
import type { Money } from "@/lib/money/types";
import {
  type PredictiveSearchResult,
  SEARCH_TABS,
  type SearchContentType,
  type SearchSuggestion,
  type SearchTab,
} from "@/lib/search/types";
import type { ShopifyPredictiveSearchItems } from "@/lib/shopify/transforms/search/types";

export const SEARCH_TERM_MAX_LENGTH = 100;

/** Results per page on the All tab, Liquid's `results_per_page`. */
export const SEARCH_ALL_PER_PAGE = 24;

/** All-tab pages a shopper can open: the deepest one still fits each list in one 250-result Storefront request. */
export const SEARCH_ALL_MAX_PAGES = Math.floor(250 / SEARCH_ALL_PER_PAGE);

/** Words in a page result's excerpt, Liquid's `truncatewords: 24`. */
export const PAGE_EXCERPT_WORDS = 24;

/** Result types the predictive search panel groups, as in Liquid's overlay. */
export const PREDICTIVE_SEARCH_TYPES = [
  "PRODUCT",
  "COLLECTION",
  "PAGE",
  "ARTICLE",
  "QUERY",
] as const;

/** Suggestions per type, Liquid's `resources[limit]`. */
export const PREDICTIVE_SEARCH_LIMIT = 5;

/** The count that opens the search title, as Liquid's `search.results_for_html` / `search.no_results_html`. */
export function searchResultsCountLabel(count: number): string {
  return count === 0 ? "No results" : formatCount(count, "result");
}

/** Liquid's `show_search_facets`: Filters and Sort only on the Products tab, and only when the search has filters. */
export function showsSearchToolbar(tab: SearchTab, facets: Facets): boolean {
  return tab === "product" && (facets.filters.length > 0 || facets.priceRange !== undefined);
}

type SpeechResults = ArrayLike<ArrayLike<{ transcript: string }>>;

/** The slice of the Web Speech API the search field's mic uses. */
export interface SpeechRecognitionLike {
  addEventListener(type: "end" | "error", listener: () => void): void;
  addEventListener(type: "result", listener: (event: { results: SpeechResults }) => void): void;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

/** The browser's speech recognition, standard or webkit-prefixed; null hides the mic, as in Liquid. */
export function speechRecognitionOf(scope: object): SpeechRecognitionConstructor | null {
  const { SpeechRecognition, webkitSpeechRecognition } = scope as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const recognition = SpeechRecognition ?? webkitSpeechRecognition;
  return typeof recognition === "function" ? (recognition as SpeechRecognitionConstructor) : null;
}

export function speechTranscript(results: SpeechResults): string {
  return results[0]?.[0]?.transcript.trim() ?? "";
}

let refocusAfterClear = false;

/** Clear navigates to a new query, which remounts the field (keyed by query); this hands focus across. */
export function markRefocusAfterClear() {
  refocusAfterClear = true;
}

export function takeRefocusAfterClear() {
  const pending = refocusAfterClear;
  refocusAfterClear = false;
  return pending;
}

/** The mic's click handler: one recognition per session, since a finished one cannot always start again. */
export function createVoiceSearch(
  Recognition: SpeechRecognitionConstructor,
  lang: string,
  onTranscript: (transcript: string) => void,
): () => void {
  let listening: SpeechRecognitionLike | null = null;
  return () => {
    if (listening) return;
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.addEventListener("result", (event) => {
      const transcript = speechTranscript(event.results);
      if (transcript) onTranscript(transcript);
    });
    const release = () => {
      if (listening === recognition) listening = null;
    };
    recognition.addEventListener("end", release);
    recognition.addEventListener("error", release);
    listening = recognition;
    try {
      recognition.start();
    } catch {
      release();
    }
  };
}

type Items = ShopifyPredictiveSearchItems;

/** The fields the panel reads from each group. */
export interface PredictiveSearchItems {
  articles: Pick<Items["articles"][number], "blog" | "handle" | "id" | "publishedAt" | "title">[];
  collections: Pick<Items["collections"][number], "handle" | "id" | "title">[];
  pages: Pick<Items["pages"][number], "handle" | "id" | "title">[];
  products: Pick<
    Items["products"][number],
    "featuredImage" | "handle" | "id" | "priceRange" | "title"
  >[];
  queries: Pick<Items["queries"][number], "styledText" | "text">[];
}

/** Every predictive group with its storefront links; prices compare in cents, as Liquid's `priceLabel` does. */
export function toPredictiveSearchResult(items: PredictiveSearchItems): PredictiveSearchResult {
  const cents = (money: Pick<Money, "amount">) => Math.round(Number(money.amount) * 100);
  return {
    articles: items.articles.map((article) => ({
      href: `/blogs/${article.blog.handle}/${article.handle}`,
      id: article.id,
      publishedAt: article.publishedAt,
      title: article.title,
    })),
    collections: items.collections.map((collection) => ({
      href: `/collections/${collection.handle}`,
      id: collection.id,
      title: collection.title,
    })),
    pages: items.pages.map((page) => ({
      href: `/pages/${page.handle}`,
      id: page.id,
      title: page.title,
    })),
    products: items.products.map((product) => {
      const max = cents(product.priceRange.maxVariantPrice);
      return {
        featuredImage: product.featuredImage
          ? {
              altText: product.featuredImage.altText ?? "",
              height: product.featuredImage.height ?? 0,
              url: product.featuredImage.url,
              width: product.featuredImage.width ?? 0,
            }
          : null,
        handle: product.handle,
        id: product.id,
        price: product.priceRange.minVariantPrice,
        priceVaries: max !== cents(product.priceRange.minVariantPrice),
        title: product.title,
      };
    }),
    queries: items.queries.map(({ styledText, text }) => ({ styledText, text })),
  };
}

/** A predictive search `limit` parameter, clamped to the 1–10 Shopify accepts. */
export function predictiveSearchLimit(value: string | null, fallback: number): number {
  const limit = Number(value?.trim() || Number.NaN);
  return Number.isFinite(limit) ? Math.min(10, Math.max(1, Math.trunc(limit))) : fallback;
}

/** Full search results first, then predictive ones it lacks, up to the limit. */
export function mergePredictiveProducts<T extends { id: string }>(
  searched: T[],
  predicted: T[],
  limit: number,
): T[] {
  const ids = new Set<string>();
  return [...searched, ...predicted]
    .filter((product) => !ids.has(product.id) && ids.add(product.id))
    .slice(0, limit);
}

/** The results tab named by `?type=`, defaulting to "all" for missing or unknown values. */
export function toSearchTab(value: string | undefined): SearchTab {
  return SEARCH_TABS.find((tab) => tab === value) ?? "all";
}

/** A tab's URL keeps only the term: filters and sort belong to the products tab they were set on. */
export function searchTabHref(query: string, tab: SearchTab): string {
  const params = new URLSearchParams({ q: query });
  if (tab !== "all") params.set("type", tab);
  return `/search?${params.toString()}`;
}

/** Content types a tab lists below (or instead of) the product grid. */
export function searchContentTypes(tab: SearchTab): SearchContentType[] {
  if (tab === "all") return ["page", "article"];
  return tab === "product" ? [] : [tab];
}

/** A product search runs only for a term, on a tab that lists products; with no term Liquid shows only popular searches. */
export function searchesProducts({ query, tab }: { query: string; tab: SearchTab }): boolean {
  return query.trim().length > 0 && tabListsProducts(tab);
}

/** `?page=` as a whole number from 1, else the first page. */
export function toSearchPage(value: string | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function searchPageCount(total: number, perPage = SEARCH_ALL_PER_PAGE): number {
  return Math.ceil(total / perPage);
}

interface SearchSlice {
  count: number;
  start: number;
}

/**
 * One All page of Liquid's single result list. A search over every type returns at most two pages and articles, all
 * on its first page, so page 1 holds them and fills up with products, and later pages carry on through the products.
 */
export function searchAllSlices({
  contentCount,
  page,
  perPage = SEARCH_ALL_PER_PAGE,
  productTotal,
}: {
  contentCount: number;
  page: number;
  perPage?: number;
  productTotal: number;
}): { content: SearchSlice | null; products: SearchSlice | null } {
  const start = page === 1 ? 0 : (page - 1) * perPage - contentCount;
  const end = Math.min(page * perPage - contentCount, productTotal);
  return {
    content: page === 1 && contentCount > 0 ? { count: contentCount, start: 0 } : null,
    products: end > start ? { count: end - start, start } : null,
  };
}

/** Liquid's `truncatewords`: the first words, then "..." when any were cut. */
export function truncateWords(text: string, count: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length > count ? `${words.slice(0, count).join(" ")}...` : words.join(" ");
}

/** Tabs that show the product grid. */
export function tabListsProducts(tab: SearchTab): boolean {
  return tab === "all" || tab === "product";
}

/** Nothing anywhere on the tab: no pages or articles, and no products where the tab lists them. */
export function isSearchEmpty({
  contentCount,
  hasFilters,
  productTotal,
  tab,
}: {
  contentCount: number;
  /** Filters narrow the products: an empty grid then keeps its filter controls, so it never counts. */
  hasFilters: boolean;
  productTotal: number;
  tab: SearchTab;
}): boolean {
  const listsProducts = tabListsProducts(tab);
  if (listsProducts && hasFilters) return false;
  return contentCount === 0 && (!listsProducts || productTotal === 0);
}
