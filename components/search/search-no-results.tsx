import { SearchIcon } from "lucide-react";

import { Link } from "@/components/ui/link";
import { searchTabHref } from "@/lib/search";

/** Suggested terms as pill links to their own search. */
export function PopularSearches({
  heading,
  terms,
}: {
  heading: string;
  terms: ReadonlyArray<string>;
}) {
  if (terms.length === 0) return null;
  return (
    <div className="grid justify-items-center gap-5 text-center">
      <h2 className="text-xs leading-[1.2] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
        {heading}
      </h2>
      <ul className="flex flex-wrap justify-center gap-3">
        {terms.map((term) => (
          <li key={term}>
            <Link
              className="group inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm leading-[1.6] transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
              href={searchTabHref(term, "all")}
            >
              <SearchIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground group-hover:text-inherit"
              />
              {term}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A term with nothing on the current tab: the title already says so, so a hint and terms to try instead. */
export function SearchNoResults({ popularTerms }: { popularTerms: ReadonlyArray<string> }) {
  return (
    <div className="grid justify-items-center gap-8 py-8 text-center" data-slot="search-empty">
      <div className="grid justify-items-center gap-4">
        <SearchIcon aria-hidden="true" className="size-12 text-muted-foreground" />
        <p className="max-w-120 text-sm text-muted-foreground">
          Check the spelling, or try a different search term.
        </p>
      </div>
      <PopularSearches heading="Try searching for" terms={popularTerms} />
    </div>
  );
}
