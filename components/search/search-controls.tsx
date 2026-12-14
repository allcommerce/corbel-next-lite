import { cn } from "cn";
import { SearchIcon } from "lucide-react";

import { Link } from "@/components/ui/link";
import { searchTabHref } from "@/lib/search";
import { SEARCH_TABS, type SearchTab } from "@/lib/search/types";

import { SearchFieldInput } from "./search-controls-client";

const TAB_LABELS: Record<SearchTab, string> = {
  all: "All",
  article: "Articles",
  page: "Pages",
  product: "Products",
};

/** A plain GET form, so searching again works before hydration and without JavaScript. */
export function SearchForm({ query, tab }: { query: string; tab: SearchTab }) {
  return (
    <form
      action="/search"
      className="flex max-w-160 items-center overflow-hidden rounded-lg border border-input bg-surface transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-1 focus-within:ring-ring"
      method="get"
      role="search"
    >
      <label className="sr-only" htmlFor="search-page-input">
        Search for products, articles, ideas
      </label>
      <SearchIcon aria-hidden className="mx-3 size-5 shrink-0 text-muted-foreground md:mx-4" />
      <SearchFieldInput defaultValue={query} key={query} />
      {tab !== "all" && <input name="type" type="hidden" value={tab} />}
      <button
        className="h-11 shrink-0 cursor-pointer bg-foreground px-3 text-xs font-medium tracking-[0.04em] text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring md:h-13 md:px-6 md:text-sm"
        type="submit"
      >
        Search
      </button>
    </form>
  );
}

export function SearchTabs({ current, query }: { current: SearchTab; query: string }) {
  return (
    <nav aria-label="Search result types">
      <ul className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]">
        {SEARCH_TABS.map((tab) => (
          <li key={tab}>
            <Link
              aria-current={tab === current ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex min-h-11 min-w-11 items-center justify-center border-b-2 border-transparent px-3 py-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground md:px-4 md:py-3 md:text-sm",
                tab === current && "border-foreground font-medium text-foreground",
              )}
              href={searchTabHref(query, tab)}
            >
              {TAB_LABELS[tab]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
