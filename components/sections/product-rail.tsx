"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

interface ProductRailProps {
  children: ReactNode;
  label: string;
}

/** Horizontally scrolling, snap-aligned row; the arrows page by the visible width. */
export function ProductRail({ children, label }: ProductRailProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ atEnd: false, atStart: true });

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    setEdges({
      atEnd: list.scrollLeft + list.clientWidth >= list.scrollWidth - 2,
      atStart: list.scrollLeft <= 2,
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
    list.scrollBy({ behavior: reduce ? "auto" : "smooth", left: direction * list.clientWidth });
  };

  const arrow =
    "flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-background transition-colors hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="grid gap-5">
      <ul
        aria-label={label}
        className="-mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-5 overflow-x-auto px-gutter [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={listRef}
      >
        {children}
      </ul>
      <div
        className="flex justify-end gap-2.5 data-[hidden=true]:hidden"
        data-hidden={edges.atStart && edges.atEnd}
      >
        <button
          aria-label="Previous products"
          className={arrow}
          disabled={edges.atStart}
          onClick={() => page(-1)}
          type="button"
        >
          <ChevronLeftIcon aria-hidden className="size-4" />
        </button>
        <button
          aria-label="Next products"
          className={arrow}
          disabled={edges.atEnd}
          onClick={() => page(1)}
          type="button"
        >
          <ChevronRightIcon aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
