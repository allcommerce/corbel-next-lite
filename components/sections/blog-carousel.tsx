"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";

import { BLOG_CONTROLS, BLOG_GRID } from "./section-styles";

const ARROW =
  "flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:not-aria-disabled:border-foreground hover:not-aria-disabled:bg-foreground hover:not-aria-disabled:text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40";

interface BlogCarouselProps {
  children?: ReactNode;
  /** Cards rendered in the strip. */
  count: number;
  /** Names the strip for assistive tech, as Liquid's track label. */
  label?: string;
  /** Cards the section asked for; the arrow row shows whenever this is over one, matching the loading skeleton. */
  slots?: number;
}

/**
 * Liquid's swipe strip: the arrows sit under the cards below 750px and are drawn on the server, so a strip that
 * overflows on hydration takes no extra room. Edge arrows are aria-disabled rather than disabled so a focused arrow
 * keeps focus when the strip reaches its end.
 */
export function BlogCarousel({ children, count, label, slots = count }: BlogCarouselProps) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ atEnd: count < 2, atStart: true });

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const start = Math.abs(list.scrollLeft);
    setEdges({
      atEnd: start + list.clientWidth >= list.scrollWidth - 2,
      atStart: start <= 2,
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
    if (direction === -1 ? edges.atStart : edges.atEnd) return;
    const list = listRef.current;
    if (!list) return;
    const isRtl = getComputedStyle(list).direction === "rtl";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({
      behavior: reduce ? "auto" : "smooth",
      left: direction * (isRtl ? -1 : 1) * list.clientWidth,
    });
  };

  return (
    <div className="grid gap-4 min-[750px]:gap-0">
      <ul aria-label={label} className={BLOG_GRID} id={listId} ref={listRef}>
        {children}
      </ul>
      {slots > 1 && (
        <div className={BLOG_CONTROLS} data-slot="blog-controls">
          <button
            aria-controls={listId}
            aria-disabled={edges.atStart}
            aria-label="Previous slide"
            className={ARROW}
            onClick={() => page(-1)}
            type="button"
          >
            <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
          <button
            aria-controls={listId}
            aria-disabled={edges.atEnd}
            aria-label="Next slide"
            className={ARROW}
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
