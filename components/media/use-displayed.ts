"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * False while the element is laid out at no size: under display:none, as the responsive gallery copy for the other
 * breakpoint is. A size observer, not an intersection one, so a tile scrolled out of view keeps playing as Liquid's.
 */
export function useDisplayed(ref: RefObject<Element | null>): boolean {
  const [displayed, setDisplayed] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { height, width } = entry.contentRect;
      setDisplayed(width > 0 || height > 0);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return displayed;
}
