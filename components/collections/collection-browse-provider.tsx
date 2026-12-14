"use client";

import { CollectionProvider, useCollection } from "@shopify/hydrogen/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  use,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  shownProductCount,
  withoutCollectionDefaultSort,
  withoutPageParam,
} from "@/lib/collections";
import type { BrowseState } from "@/lib/collections/types";
import { formatShowingCount } from "@/lib/content";

interface CollectionBrowseProviderProps {
  children: ReactNode;
  handle: string;
  path: string;
  /** A numbered grid: a new filter or sort drops `page`, as Liquid's facet form submits without it. */
  resetsPage?: boolean;
  state: BrowseState | Promise<BrowseState>;
}

/** The Filters button's label and applied-filter badge. */
export function CollectionFilterTriggerLabel({
  className,
  label,
}: {
  className?: string;
  label: string;
}) {
  const activeCount = useCollection((state) => state.filters.length);
  if (activeCount === 0) return <span className={className}>{label}</span>;
  // Flex items are joined with spaces in the accessible name, so one hidden phrase reads "Filters, 2 applied".
  return (
    <>
      <span aria-hidden="true" className={className}>
        {label}
      </span>
      <span
        aria-hidden="true"
        className="flex size-5 items-center justify-center rounded-full bg-foreground text-xs text-background max-[750px]:absolute max-[750px]:-end-1 max-[750px]:-top-2"
      >
        {activeCount}
      </span>
      <span className="sr-only">{`${label}, ${activeCount} applied`}</span>
    </>
  );
}

export function CollectionBrowseProvider({
  children,
  handle,
  path,
  resetsPage = false,
  state,
}: CollectionBrowseProviderProps) {
  const { dataSearch } = state instanceof Promise ? use(state) : state;
  const searchParams = useSearchParams();
  const router = useRouter();

  const [loaded, setLoaded] = useState<LoadedCount | null>(null);
  const loadedCount = useMemo(() => ({ loaded, setLoaded }), [loaded]);

  return (
    <CollectionProvider
      data={{ dataSearch, handle }}
      urlSearch={searchParams.toString()}
      onChange={(search) =>
        router.push(
          `${path}${withoutCollectionDefaultSort(resetsPage ? withoutPageParam(search) : search)}`,
          { scroll: false },
        )
      }
    >
      <LoadedCountContext value={loadedCount}>{children}</LoadedCountContext>
    </CollectionProvider>
  );
}

interface LoadedCount {
  count: number;
  key: string;
}

const LoadedCountContext = createContext<{
  loaded: LoadedCount | null;
  setLoaded: (loaded: LoadedCount) => void;
} | null>(null);

/** The grid reports how many products it shows, so the toolbar count follows Load more. */
export function usePublishLoadedCount(key: string, count: number) {
  const setLoaded = useContext(LoadedCountContext)?.setLoaded;
  useEffect(() => {
    setLoaded?.({ count, key });
  }, [count, key, setLoaded]);
}

interface BrowseShownCountProps {
  initial: number;
  resultKey: string;
  total: number;
}

/** "Showing X of Y products", X following the products the grid has loaded for this result. */
export function BrowseShownCount({ initial, resultKey, total }: BrowseShownCountProps) {
  const loaded = useContext(LoadedCountContext)?.loaded;
  return formatShowingCount(shownProductCount(initial, resultKey, loaded), total);
}
