import { cn } from "cn";
import type { ComponentProps } from "react";

import { Price } from "@/components/product/price";
import { isMarkedDown } from "@/lib/product";

interface ProductPriceProps extends ComponentProps<"div"> {
  amount: string;
  currencyCode: string;
  compareAtAmount?: string;
}

const PRICE_CLASS = "font-medium tracking-normal text-foreground";
const PAGE_PRICE_CLASS = "text-2xl leading-[1.2]";

/**
 * Liquid's product price: the price, then any compare-at price struck through beside it. On the product page both
 * sit inline in a block as in Liquid, so the row's line box takes the body strut as well as the price.
 */
export function ProductPrice({
  amount,
  currencyCode,
  compareAtAmount,
  className,
  ...props
}: ProductPriceProps) {
  return (
    <div className={className} {...props}>
      <Price
        amount={amount}
        currencyCode={currencyCode}
        className={cn(PRICE_CLASS, PAGE_PRICE_CLASS)}
      />
      {isMarkedDown(amount, compareAtAmount) && (
        <Price
          amount={compareAtAmount}
          currencyCode={currencyCode}
          className="ms-3 text-sm text-muted-foreground line-through"
        />
      )}
    </div>
  );
}

/** The product page price row's line box with nothing drawn, for placeholders while the price is unknown. */
export function ProductPriceSpace({ className, ...props }: ComponentProps<"div">) {
  return (
    <div aria-hidden="true" className={cn("invisible", className)} {...props}>
      <span className={cn("font-mono tabular-nums", PRICE_CLASS, PAGE_PRICE_CLASS)}>{"​"}</span>
    </div>
  );
}
