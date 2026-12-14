"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { collectionScrollerOverflows } from "@/lib/sections";

interface CollectionScrollerProps {
  children: ReactNode;
  className: string;
  count: number;
  label: string;
  nextLabel: string;
  previousLabel: string;
}

const ARROW =
  "flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:enabled:border-foreground hover:enabled:bg-foreground hover:enabled:text-background disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";

/** The tile list, a sideways scroller below 769px with prev/next buttons that page by its visible width. */
export function CollectionScroller({
  children,
  className,
  count,
  label,
  nextLabel,
  previousLabel,
}: CollectionScrollerProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const knownOverflow = collectionScrollerOverflows(count);
  const [edges, setEdges] = useState({
    atEnd: knownOverflow !== true,
    atStart: true,
    overflows: knownOverflow !== false,
  });

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    setEdges({
      atEnd: list.scrollLeft + list.clientWidth >= list.scrollWidth - 2,
      atStart: list.scrollLeft <= 2,
      overflows: list.scrollWidth > list.clientWidth + 2,
    });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  const page = (direction: -1 | 1) => {
    const list = listRef.current;
    if (!list) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = direction * list.clientWidth * (document.dir === "rtl" ? -1 : 1);
    list.scrollBy({ behavior: reduce ? "auto" : "smooth", left: step });
  };

  return (
    <div>
      <ul aria-label={label} className={className} ref={listRef}>
        {children}
      </ul>
      {/* The row is server-rendered whenever the tiles may overflow, and only turns invisible, so it never shifts the page. */}
      {knownOverflow !== false && (
        <div
          className={cn(
            "mt-4 flex justify-center gap-3 min-[769px]:hidden",
            !edges.overflows && "invisible",
          )}
        >
          <button
            aria-label={previousLabel}
            className={ARROW}
            disabled={edges.atStart}
            onClick={() => page(-1)}
            type="button"
          >
            <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
          <button
            aria-label={nextLabel}
            className={ARROW}
            disabled={edges.atEnd}
            onClick={() => page(1)}
            type="button"
          >
            <ChevronRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
        </div>
      )}
    </div>
  );
}
