"use client";

import { cn } from "cn";
import { ArrowUpIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { shopConfig } from "@/lib/config";

// Liquid's bottom-right button: shows after two screens of scrolling and rises above the mobile tab bar while it shows, by transform so the rise is no layout shift.
export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const update = () => setIsVisible(window.scrollY > window.innerHeight * 2);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      aria-hidden={!isVisible}
      aria-label="Back to top"
      className={cn(
        "fixed bottom-[calc(env(safe-area-inset-bottom,0px)+2rem)] z-30 flex size-11 translate-y-[calc(var(--back-to-top-drop,0rem)-var(--back-to-top-lift,0rem))] cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-[0_2px_8px_rgb(0_0_0/0.1)] transition-[opacity,translate] duration-300 hover:border-foreground data-[visible=false]:pointer-events-none data-[visible=false]:opacity-0 data-[visible=false]:[--back-to-top-drop:1rem] motion-reduce:transition-none max-[769px]:[body:has([data-slot=mobile-bottom-nav][data-hidden=false])_&]:[--back-to-top-lift:3rem]",
        // The agent's action bar holds the bottom-right corner when it is on.
        shopConfig.agent.isEnabled ? "start-8" : "end-8",
      )}
      data-visible={isVisible}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ behavior: reduce ? "auto" : "smooth", top: 0 });
        document.getElementById("main-content")?.focus({ preventScroll: true });
      }}
      tabIndex={isVisible ? 0 : -1}
      type="button"
    >
      <ArrowUpIcon aria-hidden className="size-4" />
    </button>
  );
}
