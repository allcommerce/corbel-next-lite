import type { ReactNode } from "react";

interface CollectionLayoutProps {
  children: ReactNode;
  /** The inline filter column beside the grid from 990px; narrower, the drawer holds the filters. */
  filters: ReactNode;
}

/** The filter column beside the results at 990px and up, the grid alone below. */
export function CollectionLayout({ children, filters }: CollectionLayoutProps) {
  return (
    <div
      className="grid items-start gap-8 min-[990px]:grid-cols-[260px_minmax(0,1fr)]"
      data-filter-column="start"
    >
      <section
        aria-labelledby="filter-column-title"
        className="hidden flex-col pt-8 min-[990px]:flex"
        data-slot="filter-column"
      >
        <h2
          className="mb-4 text-xs leading-[1.6] font-medium tracking-[0.1em] text-muted-foreground uppercase"
          id="filter-column-title"
        >
          Filters
        </h2>
        {filters}
      </section>
      <div className="grid content-start gap-5 pt-3 min-[750px]:pt-8">{children}</div>
    </div>
  );
}
