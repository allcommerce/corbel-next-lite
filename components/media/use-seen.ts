"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * True from the first time the element comes within `rootMargin` of the viewport. An element under display:none
 * never intersects, so the copy of a gallery hidden at this breakpoint loads nothing.
 */
export function useSeen(ref: RefObject<Element | null>, rootMargin = "200px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (seen || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}
