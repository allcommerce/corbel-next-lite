"use client";

import type { ReactNode } from "react";

interface ActionBarProps {
  children?: ReactNode;
}

// Rises over the mobile tab bar by transform, so the tab bar hiding on scroll is no layout shift.
export function ActionBar({ children }: ActionBarProps) {
  if (!children) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40 transition-[translate] duration-300 motion-reduce:transition-none max-[769px]:[body:has([data-slot=mobile-bottom-nav][data-hidden=false])_&]:-translate-y-[calc(4rem+env(safe-area-inset-bottom,0px))] flex items-center bg-input/80 backdrop-blur-md h-12 rounded-full shadow-[0px_2px_4px_0px_rgba(90,90,90,0.30)] outline -outline-offset-1 outline-border/35 px-2">
      {children}
    </div>
  );
}
