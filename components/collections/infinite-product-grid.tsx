"use client";

import { useCollection } from "@shopify/hydrogen/react";
import { cn } from "cn";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";

import { ProductCard, type ProductCardProps } from "@/components/product-card/product-card";
import { getBrowseSearch, isScrollIntentKey, isSearchPageSource } from "@/lib/collections";
import { loadMoreBrowseProductsAction } from "@/lib/collections/action";
import type { BrowseSource } from "@/lib/collections/types";
import { formatCount, formatShowingCount } from "@/lib/content";
import type { PageInfo } from "@/lib/pagination/types";
import type { ProductCard as ProductCardType, ProductPage } from "@/lib/product/types";

import { BROWSE_GRID_GAP, SEARCH_GRID_CLASS } from "./browse-grid";
import { usePublishLoadedCount } from "./collection-browse-provider";

interface InfiniteProductGridProps {
  cardLayout: ProductCardProps["layout"];
  children: ReactNode;
  initialPageInfo: PageInfo;
  initialProductIds: string[];
  resultKey: string;
  source: BrowseSource;
  /** Matches behind the result, null when Shopify gives no count; the load-more announcement reads it. */
  total: number | null;
}

// A load-more row that sits in full view this long means auto-load is not coming; offer the button.
const STALLED_AFTER_MS = 1000;

interface PageRequest {
  cursor: string;
  result: Promise<ProductPage>;
  search: string;
  settled: boolean;
}

const LOAD_MORE_BUTTON_CLASS =
  "min-h-11 cursor-pointer rounded-lg border border-border bg-background px-4 text-xs font-medium tracking-[0.06em] text-foreground uppercase aria-disabled:cursor-not-allowed";

export function InfiniteProductGrid({
  cardLayout,
  children,
  initialPageInfo,
  initialProductIds,
  resultKey,
  source,
  total,
}: InfiniteProductGridProps) {
  // The store, not a server snapshot, is the single source of truth for filters and sort mid-scroll.
  const search = useCollection(getBrowseSearch);
  const isPending = useCollection((state) => state.status === "loading");
  const [additionalProducts, setAdditionalProducts] = useState<ProductCardType[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo>(initialPageInfo);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [focusRequest, setFocusRequest] = useState<{ target: number | "retry" } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const loadingRef = useRef(false);
  const userScrolledRef = useRef(false);
  const pointerDownRef = useRef(false);
  const intersectingRef = useRef(false);
  const nextPageRef = useRef<PageRequest | null>(null);
  const { endCursor, hasNextPage } = pageInfo;
  const loadedCount = initialProductIds.length + additionalProducts.length;
  usePublishLoadedCount(resultKey, loadedCount);

  // One request per cursor: the idle prefetch and the load that shows it share it, and a retry replaces a failed one.
  const requestPage = useEffectEvent((cursor: string, retry = false): PageRequest => {
    const current = nextPageRef.current;
    if (current && current.cursor === cursor && current.search === search && !retry) return current;
    const request: PageRequest = {
      cursor,
      result: loadMoreBrowseProductsAction({ cursor, search, source }),
      search,
      settled: false,
    };
    const settle = () => {
      request.settled = true;
    };
    request.result.then(settle, settle);
    nextPageRef.current = request;
    return request;
  });

  const loadMorePage = useEffectEvent(async (trigger: "button" | "scroll") => {
    // This grid's cursor belongs to the settled browse state; the next state remounts the grid.
    if (isPending || loadingRef.current || !pageInfo.hasNextPage || !pageInfo.endCursor) return;
    loadingRef.current = true;
    // Each page needs its own gesture, so a Tab focus-scroll never chains loads.
    userScrolledRef.current = false;
    const request = requestPage(pageInfo.endCursor, failed);
    // A prefetched page lands in this task, before a spinner could paint.
    if (!request.settled) setIsLoading(true);
    const shownBefore = gridRef.current?.children.length ?? 0;

    try {
      const result = await request.result;
      // Live cursor pages can re-emit a boundary product if the ranking shifts mid-scroll; skip ids already shown.
      const seen = new Set([...initialProductIds, ...additionalProducts.map(({ id }) => id)]);
      const fresh = result.products.filter((product) => !seen.has(product.id));
      setAdditionalProducts((prev) => [...prev, ...fresh]);
      setPageInfo(result.pageInfo);
      setFailed(false);
      setStalled(false);
      if (trigger === "button") {
        const shown = loadedCount + fresh.length;
        if (fresh.length > 0) setFocusRequest({ target: shownBefore });
        // An auto-load must not interrupt a screen reader; only an explicit press is announced.
        setAnnouncement(
          total === null
            ? `${formatCount(shown, "product")} shown`
            : formatShowingCount(shown, total),
        );
      }
    } catch {
      setFailed(true);
      if (trigger === "button") setFocusRequest({ target: "retry" });
    } finally {
      setIsLoading(false);
      loadingRef.current = false;
    }
  });

  const maybeLoad = useEffectEvent(() => {
    if (userScrolledRef.current && intersectingRef.current && !failed) void loadMorePage("scroll");
  });

  // The next page is fetched while the shopper reads this one, so scrolling, End or a scrollbar drag that reaches
  // the end appends it at once instead of moving a footer already in view.
  useEffect(() => {
    if (!hasNextPage || !endCursor || isPending || failed) return;
    const prefetch = () => void requestPage(endCursor).result.catch(() => {});
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(prefetch, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 200);
    return () => clearTimeout(id);
  }, [endCursor, failed, hasNextPage, isPending]);

  // A pressed button unmounts when its page lands or fails; carry focus to the new cards or the retry.
  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.target === "retry") {
      retryRef.current?.focus();
      return;
    }
    const item = gridRef.current?.children[focusRequest.target];
    (
      item?.querySelector<HTMLElement>("a[href]") ?? item?.querySelector<HTMLElement>("button")
    )?.focus();
  }, [focusRequest]);

  // Liquid's WCAG 2.1.1 gate: auto-load follows a scroll gesture, never a keyboard focus-scroll.
  useEffect(() => {
    if (!hasNextPage) return;
    const onGesture = () => {
      if (userScrolledRef.current) return;
      userScrolledRef.current = true;
      maybeLoad();
    };
    const onPointerDown = () => {
      pointerDownRef.current = true;
    };
    const onPointerUp = () => {
      pointerDownRef.current = false;
    };
    // Dragging the scrollbar or pressing its track sends only pointer and scroll events.
    const onScroll = () => {
      if (pointerDownRef.current) onGesture();
    };
    const onKey = (event: KeyboardEvent) => {
      // Chromium can drop pointerup after a scrollbar drag; a key press ends the press so Tab never arms.
      pointerDownRef.current = false;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!isScrollIntentKey({ key: event.key, target })) return;
      userScrolledRef.current = true;
      maybeLoad();
    };
    window.addEventListener("wheel", onGesture, { passive: true });
    window.addEventListener("touchmove", onGesture, { passive: true });
    window.addEventListener("keydown", onKey, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onGesture);
      window.removeEventListener("touchmove", onGesture);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("scroll", onScroll);
    };
  }, [hasNextPage]);

  // Re-arm the observer per cursor so a sentinel still in view after a page lands triggers the next load.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || !endCursor) return;

    const observer = new IntersectionObserver(
      (entries) => {
        intersectingRef.current = entries[0]?.isIntersecting ?? false;
        maybeLoad();
      },
      // Load 2000px ahead so the page lands before the grid's end scrolls in; the huge top margin counts a
      // sentinel that End or a fast scrollbar drag carried above the viewport as reached.
      { rootMargin: "1000000px 0px 2000px" },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      intersectingRef.current = false;
    };
  }, [endCursor, hasNextPage]);

  useEffect(() => {
    const row = loadMoreRef.current;
    // Re-armed per cursor: a row still in full view after a page lands fires no new intersection.
    if (!row || !hasNextPage || !endCursor || failed) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer);
        if (!entries[0]?.isIntersecting) return;
        timer = setTimeout(() => {
          if (!loadingRef.current) setStalled(true);
        }, STALLED_AFTER_MS);
      },
      { threshold: 1 },
    );
    observer.observe(row);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [endCursor, failed, hasNextPage]);

  const searchGrid = isSearchPageSource(source);

  return (
    <div
      className="grid grid-cols-1 gap-12 transition-opacity duration-200 data-[pending=true]:pointer-events-none data-[pending=true]:opacity-50"
      data-pending={isPending}
    >
      <div
        ref={gridRef}
        className={cn(
          "grid grid-cols-2 min-[750px]:grid-cols-3",
          BROWSE_GRID_GAP,
          searchGrid && SEARCH_GRID_CLASS,
        )}
        // The search grid keeps Liquid's fixed columns: no collection density selector reaches it.
        data-browse-grid={searchGrid ? undefined : ""}
        data-card-rows
      >
        {children}
        {initialPageInfo.hasNextPage &&
          additionalProducts.map((product) => (
            <ProductCard
              key={product.id}
              layout={cardLayout}
              product={product}
              outOfStockText="Sold out"
            />
          ))}
      </div>
      {(hasNextPage || failed) && (
        // Liquid's 1px <load-more> row, which a failed load grows so its retry box clears the footer.
        <div
          ref={loadMoreRef}
          className={
            failed
              ? "relative flex justify-center"
              : "relative flex h-px items-center justify-center"
          }
          data-slot="load-more"
        >
          <div
            ref={sentinelRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            data-slot="load-more-sentinel"
          />
          {failed ? (
            <div className="flex flex-col items-center gap-3 text-center text-sm" role="alert">
              <p className="text-muted-foreground">Couldn&apos;t load more products.</p>
              <button
                ref={retryRef}
                aria-disabled={isLoading}
                className={LOAD_MORE_BUTTON_CLASS}
                onClick={() => void loadMorePage("button")}
                type="button"
              >
                {isLoading ? "Loading…" : "Retry"}
              </button>
            </div>
          ) : (
            <>
              {isLoading && (
                <div className="absolute" role="status">
                  <span
                    aria-hidden="true"
                    className="block size-7 animate-spin rounded-full border-2 border-border border-t-foreground motion-reduce:animate-none motion-reduce:border-muted-foreground"
                  />
                  <span className="sr-only">Loading…</span>
                </div>
              )}
              <button
                aria-disabled={isLoading}
                className={cn(
                  LOAD_MORE_BUTTON_CLASS,
                  "pointer-events-none absolute opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100 data-[stalled=true]:pointer-events-auto data-[stalled=true]:opacity-100",
                )}
                data-stalled={stalled}
                onClick={() => void loadMorePage("button")}
                type="button"
              >
                {isLoading ? "Loading…" : "Load more products"}
              </button>
            </>
          )}
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
