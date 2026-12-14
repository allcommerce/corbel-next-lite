"use client";

import { useCollection } from "@shopify/hydrogen/react";
import { cn } from "cn";
import type { ReactNode } from "react";

/** Dims stale results and blocks clicks while a filter or sort change loads, as the infinite grid does. */
export function BrowsePending({
  children,
  flushPager = false,
}: {
  children: ReactNode;
  /** The pager follows the grid's last row directly, as on Liquid's search page; collections leave 48px. */
  flushPager?: boolean;
}) {
  const isPending = useCollection((state) => state.status === "loading");
  return (
    <div
      className={cn(
        "grid grid-cols-1 transition-opacity duration-200 data-[pending=true]:pointer-events-none data-[pending=true]:opacity-50",
        flushPager ? "gap-0" : "gap-12",
      )}
      data-pending={isPending}
    >
      {children}
    </div>
  );
}
