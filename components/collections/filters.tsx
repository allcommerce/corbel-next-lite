import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Facets } from "@/lib/filters/types";

import { ActiveFilterBadges, CollectionFilterSidebar } from "./filters-client";

interface CollectionFiltersProps {
  facets: Facets | Promise<Facets>;
}

interface ResolvedCollectionFiltersProps {
  facets: Promise<Facets>;
}

export function CollectionFilters({ facets }: CollectionFiltersProps) {
  if (!(facets instanceof Promise)) {
    return (
      <CollectionFilterSidebar
        filters={facets.filters}
        pricePosition={facets.pricePosition}
        priceRange={facets.priceRange}
      />
    );
  }
  return (
    <Suspense fallback={<CollectionFiltersSkeleton />}>
      <ResolvedCollectionFilters facets={facets} />
    </Suspense>
  );
}

async function ResolvedCollectionFilters({ facets }: ResolvedCollectionFiltersProps) {
  const { filters, pricePosition, priceRange } = await facets;
  return (
    <CollectionFilterSidebar
      filters={filters}
      pricePosition={pricePosition}
      priceRange={priceRange}
    />
  );
}

/** The applied filters as removable chips under the toolbar, as in the Liquid theme's toolbar meta row. */
export function ToolbarActiveFilters({ facets }: ResolvedCollectionFiltersProps) {
  return (
    <Suspense fallback={null}>
      <ResolvedToolbarActiveFilters facets={facets} />
    </Suspense>
  );
}

async function ResolvedToolbarActiveFilters({ facets }: ResolvedCollectionFiltersProps) {
  const { filters, priceRange } = await facets;
  return <ActiveFilterBadges filters={filters} priceRange={priceRange} showClear={false} />;
}

export function CollectionFiltersSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      {[0, 1, 2].map((section) => (
        <div key={section} className="grid gap-2.5">
          <Skeleton className="h-5 w-24" />
          {[0, 1, 2, 3].map((option) => (
            <Skeleton key={option} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
