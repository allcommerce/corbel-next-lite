"use client";

import { ClockIcon } from "lucide-react";

import { getLowStockQuantity } from "@/lib/product";
import { useProductForm } from "@/lib/product/client";

interface StockNoticeProps {
  quantities: Record<string, number>;
  threshold: number;
}

/** Liquid's low-stock warning above the quantity row. */
export function StockNotice({ quantities, threshold }: StockNoticeProps) {
  const { selectedVariant } = useProductForm();
  const quantity = getLowStockQuantity(quantities, selectedVariant?.id, threshold);
  // Hidden rather than unmounted, so the live region announces a variant switch that runs low.
  return (
    <p
      aria-live="polite"
      className="flex items-center gap-2 text-xs leading-[1.6] font-medium text-destructive"
      data-slot="stock-notice"
      hidden={quantity === null}
    >
      {quantity === null ? null : (
        <>
          <ClockIcon aria-hidden className="size-3.5 shrink-0" />
          {`Only ${quantity} left in stock`}
        </>
      )}
    </p>
  );
}
