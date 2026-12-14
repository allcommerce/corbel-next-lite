import { cn } from "cn";

import type { TrustStripSection } from "@/lib/sections/types";

import { BadgeIcon } from "./badge-icon";
import { SectionFrame } from "./section-frame";

// Inline is Liquid's strip: a round badge beside the copy from 750px, one row from 769px (641px for odd counts), one column on phones for odd counts.
export function TrustStrip({ section }: { section: TrustStripSection }) {
  const isStacked = section.layout === "stacked";
  const isOdd = section.items.length % 2 === 1;
  // An item without an icon keeps an empty badge slot while another has one, so the labels line up.
  const hasIcons = section.items.some((item) => item.icon);

  return (
    <SectionFrame className="border-y border-border" frame={section}>
      <ul
        className={cn(
          "grid min-[641px]:gap-6 min-[769px]:gap-8",
          isStacked && "grid-cols-2 gap-3",
          !isStacked && isOdd && "grid-cols-1 gap-2",
          !isStacked && !isOdd && "grid-cols-2 gap-3",
          isStacked || !isOdd
            ? "min-[769px]:grid-flow-col min-[769px]:auto-cols-fr min-[769px]:grid-cols-none"
            : "min-[641px]:grid-flow-col min-[641px]:auto-cols-fr min-[641px]:grid-cols-none",
        )}
      >
        {section.items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex flex-col items-center gap-3 py-3 text-center min-[641px]:py-4",
              !isStacked && "min-[750px]:flex-row min-[750px]:gap-4 min-[750px]:text-start",
              !isStacked &&
                isOdd &&
                "max-[641px]:flex-row max-[641px]:gap-4 max-[641px]:py-2 max-[641px]:text-start",
            )}
          >
            {hasIcons && (
              <span
                aria-hidden
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-full",
                  item.icon && "bg-brand/10 text-brand",
                  isStacked ? "size-12" : "size-14 min-[750px]:size-16",
                )}
              >
                {item.icon && <BadgeIcon className="size-8 min-[750px]:size-9" name={item.icon} />}
              </span>
            )}
            <div className="grid min-w-0 gap-1">
              <p className="text-xs leading-[1.6] font-medium tracking-[0.06em] uppercase">
                {item.label}
              </p>
              {item.description && (
                <p className="text-xs leading-normal text-pretty text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
