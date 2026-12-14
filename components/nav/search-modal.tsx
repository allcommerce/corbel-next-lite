"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { getSearchResultUrl } from "@shopify/hydrogen";
import { PredictiveSearchProvider } from "@shopify/hydrogen/react";
import { cn } from "cn";
import { ArrowRightIcon, Loader2, Search, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Dialog, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link } from "@/components/ui/link";
import { isSameTabLinkClick } from "@/lib/cart";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { formatPrice } from "@/lib/money";
import type { Money } from "@/lib/money/types";
import { recentlyViewedPrice } from "@/lib/product";
import { useRecentlyViewedProducts } from "@/lib/product/client";
import {
  PREDICTIVE_SEARCH_LIMIT,
  PREDICTIVE_SEARCH_TYPES,
  SEARCH_TERM_MAX_LENGTH,
  searchTabHref,
} from "@/lib/search";
import { usePredictiveSearch } from "@/lib/search/client";
import type { PredictiveSearchLink, PredictiveSearchProduct } from "@/lib/search/types";

interface SearchModalProps {
  country: CommerceLocale["country"];
}

/** Liquid's overlay shows four popular terms; the search page shows them all. */
const PANEL_POPULAR_TERMS = shopConfig.search.popularTerms.slice(0, 4);

const LINK_GROUPS = [
  { heading: "Collections", key: "collections" },
  { heading: "Pages", key: "pages" },
  { heading: "Articles", key: "articles" },
] as const;

export function SearchModal({ country }: SearchModalProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    // The panel groups every result type Liquid's overlay shows, so it asks for them itself.
    <PredictiveSearchProvider
      debounceInMs={300}
      limit={PREDICTIVE_SEARCH_LIMIT}
      types={[...PREDICTIVE_SEARCH_TYPES]}
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <SearchTrigger />
        <SearchDialogContent country={country} open={open} onClose={() => setOpen(false)} />
      </Dialog>
    </PredictiveSearchProvider>
  );
}

function SearchTrigger() {
  return (
    <DialogTrigger
      render={
        <button
          type="button"
          className="flex size-11 items-center justify-center text-foreground hover:text-foreground/80 transition-colors"
        >
          <Search className="size-5.5" />
          <span className="sr-only">Search</span>
        </button>
      }
    />
  );
}

type PanelProduct = Omit<PredictiveSearchProduct, "price" | "priceVaries"> & {
  price: Money | null;
  priceVaries: boolean;
};

interface PanelOption {
  href: string;
  /** A suggestion fills the input instead of navigating. */
  term?: string;
}

function SearchDialogContent({
  country,
  onClose,
  open,
}: {
  country: CommerceLocale["country"];
  onClose: () => void;
  open: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { query, setQuery, results, isLoading, activeIndex, setActiveIndex, reset } =
    usePredictiveSearch();
  const recentlyViewed = useRecentlyViewedProducts(open);
  const term = query.trim();
  const hasQuery = term.length > 0;
  const suggestions = hasQuery ? (results?.queries ?? []) : [];
  const products: PanelProduct[] = hasQuery
    ? (results?.products ?? [])
    : recentlyViewed.map((product) => ({
        ...product,
        price: recentlyViewedPrice(product, country),
        priceVaries: false,
      }));
  const links = LINK_GROUPS.map((group) => ({
    ...group,
    items: hasQuery ? (results?.[group.key] ?? []) : [],
  }));
  // One keyboard list in reading order: suggestions, products, then each link group.
  const options: PanelOption[] = [
    ...suggestions.map((suggestion) => ({ href: "", term: suggestion.text })),
    ...products.map((product) => ({ href: `/products/${product.handle}` })),
    ...links.flatMap((group) => group.items.map((item) => ({ href: item.href }))),
  ];
  const productsStart = suggestions.length;
  const linkStarts = links.map(
    (_, i) =>
      productsStart +
      products.length +
      links.slice(0, i).reduce((sum, group) => sum + group.items.length, 0),
  );

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);
  const navigate = useCallback(
    (href: string) => {
      router.push(href);
      requestAnimationFrame(() => onClose());
    },
    [router, onClose],
  );
  // Modified and middle clicks open a new tab, so the panel stays open for them.
  const closeOnSameTabClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isSameTabLinkClick(event, { isPortalled: false, target: null })) onClose();
  };
  const fillTerm = (text: string) => {
    if (inputRef.current) inputRef.current.value = text;
    setQuery(text);
  };
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const q = inputRef.current?.value?.trim();
    if (!q) return;
    navigate(getSearchResultUrl({ baseUrl: "/search", term: q }));
  }
  function handleKeyDown(e: ReactKeyboardEvent) {
    if (e.key === "ArrowDown" && options.length > 0) {
      e.preventDefault();
      setActiveIndex(Math.min(activeIndex + 1, options.length - 1));
      return;
    }
    if (e.key === "ArrowUp" && options.length > 0) {
      e.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, -1));
      return;
    }
    if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const option = options[activeIndex];
      if (option?.term) fillTerm(option.term);
      else if (option) navigate(option.href);
    }
  }
  const hasResults = options.length > 0;
  const isPending = hasQuery && isLoading && !results;
  const isRecentShown = !hasQuery && products.length > 0;
  const isResultsShown = hasQuery && Boolean(results) && hasResults;
  const isListboxShown = isRecentShown || isResultsShown;

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 fixed inset-0 z-60 bg-black/45" />
      <DialogPrimitive.Popup
        aria-describedby={undefined}
        className="fixed inset-0 z-60 flex items-start justify-center outline-none md:px-4 md:pt-8"
        initialFocus={inputRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="data-open:animate-in data-open:slide-in-from-top-3 flex w-full flex-col overflow-hidden bg-background text-foreground max-md:h-dvh max-md:p-5 gap-5 md:max-h-[calc(100dvh-3rem)] md:max-w-235 md:rounded-lg md:border md:border-border md:p-8">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <div className="flex items-center gap-3">
            <form onSubmit={handleSubmit} role="search" className="flex min-w-0 flex-1">
              <label className="sr-only" htmlFor="search-modal-input">
                Search for products, articles, ideas
              </label>
              <div className="flex min-w-0 flex-1 items-center rounded-lg border has-[>button]:pe-1 border-input bg-surface transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
                <input
                  ref={inputRef}
                  id="search-modal-input"
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  name="q"
                  role="combobox"
                  placeholder="Search for products, articles, ideas…"
                  maxLength={SEARCH_TERM_MAX_LENGTH}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  aria-autocomplete="list"
                  aria-expanded={isListboxShown}
                  aria-controls="search-modal-results"
                  aria-activedescendant={
                    activeIndex >= 0 ? `search-modal-item-${activeIndex}` : undefined
                  }
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-11 min-w-0 flex-1 bg-transparent ps-4 text-base text-foreground outline-none placeholder:text-muted-foreground"
                />
                {hasQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      reset();
                      if (inputRef.current) {
                        inputRef.current.value = "";
                        inputRef.current.focus();
                      }
                    }}
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </form>
            <DialogPrimitive.Close className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background transition-colors hover:border-muted-foreground hover:bg-muted">
              <X className="size-5" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </div>

          <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto overscroll-contain pb-2">
            {!hasQuery && (
              <>
                {PANEL_POPULAR_TERMS.length > 0 && (
                  <div className="grid gap-3">
                    <GroupHeading>Popular searches</GroupHeading>
                    <ul className="flex flex-wrap gap-2">
                      {PANEL_POPULAR_TERMS.map((popular) => (
                        <li key={popular}>
                          <Link
                            href={searchTabHref(popular, "product")}
                            onClick={closeOnSameTabClick}
                            className="inline-flex items-center rounded-full border border-border px-4 py-2 text-xs font-medium tracking-[0.02em] transition-colors hover:border-foreground hover:bg-foreground hover:text-background focus-visible:border-foreground focus-visible:bg-foreground focus-visible:text-background"
                          >
                            {popular}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {isRecentShown && (
                  <div id="search-modal-results" role="listbox">
                    <ProductGroup
                      activeIndex={activeIndex}
                      heading="Recently viewed"
                      onFollow={closeOnSameTabClick}
                      products={products}
                      startIndex={productsStart}
                    />
                  </div>
                )}
                <div className="flex justify-center">
                  <Link
                    href="/search"
                    onClick={closeOnSameTabClick}
                    className="button-type inline-flex items-center gap-2 py-2 text-xs font-medium"
                  >
                    View full results
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </>
            )}

            {isPending && (
              <div aria-live="polite" className="flex justify-center p-8 text-muted-foreground">
                <Loader2 aria-hidden="true" className="size-6 animate-spin" />
                <span className="sr-only">Searching…</span>
              </div>
            )}

            {hasQuery && results && !hasResults && (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                No suggestions for “{term}”
              </p>
            )}

            {isResultsShown && (
              <>
                <div
                  aria-label="Search results"
                  className="grid gap-6"
                  id="search-modal-results"
                  role="listbox"
                >
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Suggestions">
                      {suggestions.map((suggestion, i) => (
                        <button
                          aria-selected={activeIndex === i}
                          className="inline-flex cursor-pointer items-center rounded-full border border-border px-4 py-2 text-xs font-medium tracking-[0.02em] transition-colors hover:border-foreground hover:bg-foreground hover:text-background aria-selected:border-foreground aria-selected:bg-foreground aria-selected:text-background"
                          id={`search-modal-item-${i}`}
                          key={suggestion.text}
                          onClick={() => fillTerm(suggestion.text)}
                          role="option"
                          type="button"
                        >
                          {suggestion.text}
                        </button>
                      ))}
                    </div>
                  )}
                  {products.length > 0 && (
                    <ProductGroup
                      activeIndex={activeIndex}
                      heading="Products"
                      onFollow={closeOnSameTabClick}
                      products={products}
                      startIndex={productsStart}
                    />
                  )}
                  {links.map((group, groupIndex) =>
                    group.items.length > 0 ? (
                      <LinkGroup
                        activeIndex={activeIndex}
                        heading={group.heading}
                        items={group.items}
                        key={group.key}
                        onFollow={closeOnSameTabClick}
                        startIndex={linkStarts[groupIndex] ?? 0}
                      />
                    ) : null,
                  )}
                </div>
                <div className="border-t border-border pt-4 text-center">
                  <Link
                    href={getSearchResultUrl({ baseUrl: "/search", term })}
                    onClick={closeOnSameTabClick}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                  >
                    View all results for “{term}”
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

function GroupHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p className="text-xs tracking-[0.08em] text-muted-foreground uppercase" id={id}>
      {children}
    </p>
  );
}

const OPTION_ROW =
  "flex w-full cursor-pointer items-center rounded-md px-2 py-3 text-start transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-muted aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-ring";

function ProductGroup({
  activeIndex,
  heading,
  onFollow,
  products,
  startIndex,
}: {
  activeIndex: number;
  heading: string;
  onFollow: (event: MouseEvent<HTMLAnchorElement>) => void;
  products: PanelProduct[];
  /** Index of the first row in the panel's single keyboard list. */
  startIndex: number;
}) {
  const headingId = `search-modal-${heading.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div aria-labelledby={headingId} className="grid gap-3" role="group">
      <GroupHeading id={headingId}>{heading}</GroupHeading>
      <ul role="none">
        {products.map((product, i) => {
          const index = startIndex + i;
          return (
            <li className="border-b border-border last:border-b-0" key={product.id} role="none">
              <Link
                aria-selected={activeIndex === index}
                className={cn(OPTION_ROW, "gap-3")}
                href={`/products/${product.handle}`}
                id={`search-modal-item-${index}`}
                onClick={onFollow}
                role="option"
              >
                {product.featuredImage ? (
                  <Image
                    src={product.featuredImage.url}
                    alt=""
                    width={60}
                    height={60}
                    sizes="100vw"
                    className="size-15 shrink-0 rounded-md bg-muted object-cover"
                  />
                ) : (
                  <div className="size-15 shrink-0 rounded-md bg-muted" />
                )}
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate text-sm font-medium">{product.title}</span>
                  {product.price ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {product.priceVaries
                        ? `From ${formatPrice(product.price)}`
                        : formatPrice(product.price)}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const ARTICLE_DATE = new Intl.DateTimeFormat(shopConfig.localization.locale, {
  dateStyle: "medium",
});

function LinkGroup({
  activeIndex,
  heading,
  items,
  onFollow,
  startIndex,
}: {
  activeIndex: number;
  heading: string;
  items: PredictiveSearchLink[];
  onFollow: (event: MouseEvent<HTMLAnchorElement>) => void;
  startIndex: number;
}) {
  const headingId = `search-modal-${heading.toLowerCase()}`;
  return (
    <div aria-labelledby={headingId} className="grid gap-3" role="group">
      <GroupHeading id={headingId}>{heading}</GroupHeading>
      <ul role="none">
        {items.map((item, i) => {
          const index = startIndex + i;
          return (
            <li className="border-b border-border last:border-b-0" key={item.id} role="none">
              <Link
                aria-selected={activeIndex === index}
                className={cn(OPTION_ROW, "justify-between gap-2 text-sm")}
                href={item.href}
                id={`search-modal-item-${index}`}
                onClick={onFollow}
                role="option"
              >
                <span className="min-w-0 truncate">{item.title}</span>
                {item.publishedAt ? (
                  <time
                    className="shrink-0 text-xs tracking-[0.08em] text-muted-foreground uppercase"
                    dateTime={item.publishedAt}
                  >
                    {ARTICLE_DATE.format(new Date(item.publishedAt))}
                  </time>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
