import { cn } from "cn";
import Image from "next/image";

import { ArticleCard } from "@/components/blog/article-card";
import { Link } from "@/components/ui/link";
import { PAGE_EXCERPT_WORDS, truncateWords } from "@/lib/search";
import type { SearchContentResult, SearchContentType } from "@/lib/search/types";

const GROUP_HEADINGS: Record<SearchContentType, string> = { article: "Articles", page: "Pages" };

/** Liquid's page result: a bordered row with the title, an excerpt and the type at the end. */
function PageResult({ result }: { result: SearchContentResult }) {
  return (
    <li>
      <Link
        className="flex items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3 transition-colors hover:border-muted-foreground hover:bg-muted"
        href={result.href}
      >
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-sm leading-[1.3] font-medium">{result.title}</span>
          {result.excerpt && (
            <span className="line-clamp-2 text-xs text-muted-foreground">
              {truncateWords(result.excerpt, PAGE_EXCERPT_WORDS)}
            </span>
          )}
        </span>
        <span
          aria-hidden="true"
          className="shrink-0 text-xs tracking-[0.08em] text-muted-foreground uppercase"
        >
          {GROUP_HEADINGS.page}
        </span>
      </Link>
    </li>
  );
}

/** An article result without blog card data: the image over the title and its excerpt. */
function ArticleResult({ result }: { result: SearchContentResult }) {
  return (
    <li className="grid content-start gap-3">
      <Link
        aria-hidden="true"
        className="relative block aspect-3/2 overflow-hidden rounded-lg bg-muted"
        href={result.href}
        tabIndex={-1}
      >
        {result.image && (
          <Image
            alt={result.image.altText}
            className="object-cover transition-transform duration-500 hover:scale-104 motion-reduce:transition-none"
            fill
            sizes="100vw"
            src={result.image.url}
          />
        )}
      </Link>
      <h3 className="font-heading text-xl leading-tight">
        <Link className="hover:text-muted-foreground" href={result.href}>
          {result.title}
        </Link>
      </h3>
      {result.excerpt && (
        <p className="line-clamp-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          {result.excerpt}
        </p>
      )}
    </li>
  );
}

/** Pages and articles grouped by type; on All each group is named, as Liquid's results are. Articles take the blog's card, as Liquid's `article-card`. */
export function SearchContentList({
  moreHref,
  namedGroups,
  results,
  types,
}: {
  /** Next page of a single-type tab. */
  moreHref: string | null;
  /** On the All tab the groups carry headings; a single-type tab names its group for screen readers only. */
  namedGroups: boolean;
  results: SearchContentResult[];
  types: SearchContentType[];
}) {
  return (
    <div className="grid gap-12">
      {types.map((type) => {
        const group = results.filter((result) => result.type === type);
        if (group.length === 0) return null;
        return (
          <section className="grid gap-5" key={type}>
            <h2
              className={cn(
                "text-xs leading-[1.2] font-semibold tracking-[0.1em] text-muted-foreground uppercase",
                !namedGroups && "sr-only",
              )}
            >
              {GROUP_HEADINGS[type]}
            </h2>
            {type === "page" ? (
              <ul className="grid gap-2">
                {group.map((result) => (
                  <PageResult key={result.id} result={result} />
                ))}
              </ul>
            ) : (
              <ul className="grid gap-6 min-[750px]:grid-cols-2 min-[990px]:grid-cols-3 min-[990px]:gap-x-6 min-[990px]:gap-y-8">
                {group.map((result) =>
                  result.article ? (
                    <li key={result.id}>
                      <ArticleCard article={result.article} headingLevel="h3" />
                    </li>
                  ) : (
                    <ArticleResult key={result.id} result={result} />
                  ),
                )}
              </ul>
            )}
          </section>
        );
      })}
      {moreHref && (
        <Link
          className="justify-self-center text-sm font-medium underline underline-offset-4 hover:text-muted-foreground"
          href={moreHref}
        >
          More results
        </Link>
      )}
    </div>
  );
}
