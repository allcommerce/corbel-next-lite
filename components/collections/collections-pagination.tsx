import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Link } from "@/components/ui/link";
import { paginationParts } from "@/lib/pagination";

interface CollectionsPaginationProps {
  basePath: string;
  page: number;
  pages: number;
}

const ARROW_CLASS_NAME =
  "inline-flex size-11 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted";

/** A page's link; page 1 is the base path itself, which may already carry a query. */
export function pageHref(basePath: string, page: number): string {
  if (page === 1) return basePath;
  return `${basePath}${basePath.includes("?") ? "&" : "?"}page=${page}`;
}

/** Liquid's `snippets/pagination`: previous, the page numbers with the current one filled, next. */
export function CollectionsPagination({ basePath, page, pages }: CollectionsPaginationProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-8">
      {page > 1 ? (
        <Link
          aria-label="Previous page"
          className={ARROW_CLASS_NAME}
          href={pageHref(basePath, page - 1)}
        >
          <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      ) : (
        <span
          aria-hidden
          className={`${ARROW_CLASS_NAME} text-muted-foreground/50 hover:bg-transparent`}
        >
          <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
        </span>
      )}
      <ol className="flex items-center gap-1">
        {paginationParts(page, pages).map((number, index) => (
          <li key={number ?? `gap-${index}`}>
            {number === null ? (
              <span
                aria-hidden
                className="inline-flex size-11 items-center justify-center text-sm text-muted-foreground"
              >
                …
              </span>
            ) : number === page ? (
              <span
                aria-current="page"
                className="inline-flex size-11 items-center justify-center rounded-md bg-foreground text-sm text-background"
              >
                {number}
              </span>
            ) : (
              <Link
                aria-label={`Page ${number}`}
                className="inline-flex size-11 items-center justify-center rounded-md text-sm transition-colors hover:bg-muted"
                href={pageHref(basePath, number)}
              >
                {number}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link
          aria-label="Next page"
          className={ARROW_CLASS_NAME}
          href={pageHref(basePath, page + 1)}
        >
          <ChevronRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      ) : (
        <span
          aria-hidden
          className={`${ARROW_CLASS_NAME} text-muted-foreground/50 hover:bg-transparent`}
        >
          <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
        </span>
      )}
    </nav>
  );
}
