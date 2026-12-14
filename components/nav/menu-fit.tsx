"use client";

import { useEffect } from "react";

import { FALLBACK_FONT_MARGIN, fitHeaderMenu, headerMenuWraps } from "./menu-fit-measure";

/**
 * Keeps the header's menu row right after the first paint: on mount (a locale switch remounts the header without
 * running its inline script), on resize, and once the web font arrives, which never takes the row away.
 */
export function HeaderMenuFit() {
  useEffect(() => {
    if (!headerMenuWraps()) {
      fitHeaderMenu(document.fonts?.status === "loaded" ? 1 : FALLBACK_FONT_MARGIN);
    }
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitHeaderMenu(1));
    };
    let active = true;
    document.fonts?.ready.then(() => {
      if (active && !headerMenuWraps()) fitHeaderMenu(1);
    });
    window.addEventListener("resize", onResize);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
