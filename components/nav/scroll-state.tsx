"use client";

import { useEffect } from "react";

// Marks the header once the page leaves the top, so a transparent header over a hero turns solid.
export function NavScrollState({ targetId }: { targetId: string }) {
  useEffect(() => {
    const nav = document.getElementById(targetId);
    if (!nav) return;
    const update = () => nav.toggleAttribute("data-scrolled", window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [targetId]);
  return null;
}
