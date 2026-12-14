"use client";

import { cn } from "cn";
import { Loader2, MinusIcon, PlusIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

import { useCartDrawer } from "@/components/cart/context";
import { Button, buttonVariants } from "@/components/ui/button";
import { BUY_NOW_API_PATH } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import type { Money } from "@/lib/money/types";
import { useProductForm } from "@/lib/product/client";
import type { ProductFormVariant } from "@/lib/product/types";

interface BuyButtonsProps {
  /** Disables add to cart for a reason the caller states nearby, such as a quantity maximum reached. */
  addDisabled?: boolean;
  availableForSale?: boolean;
  buyItNow?: boolean;
  fallbackVariant: ProductFormVariant | undefined;
  /** The quantity a form without a picker submits, in place of the picker's 1. */
  hiddenQuantity?: number;
  /** Liquid's low-stock line, above the quantity row. */
  lowStock?: ReactNode;
  onAddToCart?: () => void;
  outOfStockText?: string;
  /** Adds the price to the add to cart label, as the product page does. */
  priceInLabel?: boolean;
  quantityPicker?: boolean;
}

export function BuyButtons({
  addDisabled = false,
  availableForSale = true,
  buyItNow = true,
  fallbackVariant,
  hiddenQuantity,
  lowStock,
  onAddToCart,
  outOfStockText = "Sold out",
  priceInLabel = true,
  quantityPicker = true,
}: BuyButtonsProps) {
  const { formProps, pending, register, selectedVariant: storeVariant } = useProductForm();
  const selectedVariant = storeVariant ?? fallbackVariant;
  const isSelectionUnresolved = !storeVariant;
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [buyItNowError, setBuyItNowError] = useState<string | null>(null);
  const [pickedQuantity, setQuantity] = useState(1);
  const quantity = hiddenQuantity ?? pickedQuantity;
  const { openOverlay } = useCartDrawer();

  // Back from checkout, the page can return from the back/forward cache still showing the spinner.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setIsBuyingNow(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  if (!selectedVariant) {
    return null;
  }
  // Selling plans are not offered here, so a variant sold only on a plan cannot be added.
  const missingRequiredPlan = selectedVariant.requiresSellingPlan;
  const requiresBundleConfiguration = selectedVariant.requiresBundleConfiguration;
  const isOutOfStock = !selectedVariant.availableForSale;
  const isAddDisabled =
    addDisabled ||
    isSelectionUnresolved ||
    isOutOfStock ||
    requiresBundleConfiguration ||
    missingRequiredPlan ||
    pending;
  // Shopify's Buy it now: only this line goes to checkout, through a cart of its own; the shopper's cart is untouched.
  const startBuyItNow = async () => {
    if (isAddDisabled || isBuyingNow) return;
    setBuyItNowError(null);
    setIsBuyingNow(true);
    const result = await startBuyNowCheckout({ merchandiseId: selectedVariant.id, quantity });
    if ("checkoutUrl" in result) {
      window.location.assign(result.checkoutUrl);
      return;
    }
    setBuyItNowError(result.error);
    setIsBuyingNow(false);
  };
  const showPrice =
    priceInLabel &&
    !pending &&
    !isSelectionUnresolved &&
    !isOutOfStock &&
    !requiresBundleConfiguration &&
    !missingRequiredPlan;
  const getButtonText = () => {
    if (pending) return "Adding to Cart...";
    if (isSelectionUnresolved) return "Add to Cart";
    if (requiresBundleConfiguration) return "Choose bundle items";
    if (missingRequiredPlan) return "Unavailable";
    if (isOutOfStock) return outOfStockText;
    return "Add to Cart";
  };
  const formAttributes = formProps({
    beforeSubmit: (event) => {
      if (
        addDisabled ||
        isSelectionUnresolved ||
        isOutOfStock ||
        requiresBundleConfiguration ||
        missingRequiredPlan ||
        pending ||
        isBuyingNow
      ) {
        event.preventDefault();
        return;
      }
      onAddToCart?.();
      openOverlay();
    },
  });
  return (
    <form {...formAttributes} className={BUY_BLOCK_CLASS}>
      <input type="hidden" {...register("merchandiseId", {})} />
      <input type="hidden" {...register("quantity", { value: quantity })} />
      <div className={BUY_BUTTONS_CLASS}>
        <div className={BUY_ROW_GROUP_CLASS}>
          {lowStock}
          <div className={BUY_ROW_CLASS}>
            {quantityPicker ? (
              <div aria-label="Item quantity" className={QUANTITY_CLASS} role="group">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  className={QUANTITY_BUTTON_CLASS}
                  disabled={quantity === 1}
                  onClick={() => setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1))}
                >
                  <MinusIcon className="size-4 shrink-0" />
                </button>
                <span
                  aria-live="polite"
                  className="flex items-center justify-center text-sm font-medium tabular-nums"
                  role="status"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  className={QUANTITY_BUTTON_CLASS}
                  disabled={quantity === 99}
                  onClick={() =>
                    setQuantity((currentQuantity) => Math.min(99, currentQuantity + 1))
                  }
                >
                  <PlusIcon className="size-4 shrink-0" />
                </button>
              </div>
            ) : null}
            <Button
              {...register("addToCart", {})}
              data-selection-unresolved={isSelectionUnresolved && !pending}
              disabled={isAddDisabled}
              className={cn(
                ADD_TO_CART_CLASS,
                "data-[selection-unresolved=true]:disabled:opacity-100",
              )}
            >
              <AddToCartLabel
                label={getButtonText()}
                price={showPrice ? formatPrice(selectedVariant.price) : undefined}
              />
            </Button>
          </div>
        </div>
        {buyItNow ? (
          <div className={cn("grid gap-2", !availableForSale && "invisible")}>
            <button
              aria-busy={isBuyingNow || undefined}
              className={BUY_IT_NOW_CLASS}
              data-selection-unresolved={isSelectionUnresolved && !pending}
              data-slot="buy-it-now"
              disabled={isAddDisabled || isBuyingNow}
              onClick={startBuyItNow}
              type="button"
            >
              {isBuyingNow ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
              <span className={cn(isBuyingNow && "sr-only")}>Buy it now</span>
            </button>
            {buyItNowError ? (
              <p className="text-sm text-destructive" role="alert">
                {buyItNowError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}

// Liquid's buy rhythm: the button row 16px above Buy it now.
const BUY_BLOCK_CLASS = "grid gap-6";
const BUY_BUTTONS_CLASS = "grid gap-4";
// Liquid's low-stock line, display:none unless the variant runs low, 8px above the quantity row.
const BUY_ROW_GROUP_CLASS = "grid gap-2";
const BUY_ROW_CLASS = "flex flex-wrap gap-3";

/** Liquid's unbranded "Buy it now": the outline button under add to cart, as wide as the buy row. */
const BUY_IT_NOW_CLASS =
  "flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] border-border bg-transparent px-4 text-sm leading-tight font-medium text-foreground button-type transition-colors hover:not-disabled:border-foreground hover:not-disabled:bg-foreground/3 disabled:cursor-not-allowed disabled:opacity-40 aria-busy:cursor-wait data-[selection-unresolved=true]:disabled:opacity-100 motion-reduce:transition-none";

/** Liquid's quantity stepper: three 46px cells in one bordered 48px box. */
const QUANTITY_CLASS =
  "grid h-12 shrink-0 grid-cols-[2.875rem_2.875rem_2.875rem] overflow-hidden rounded-lg border border-input bg-transparent";
const QUANTITY_BUTTON_CLASS =
  "flex cursor-pointer items-center justify-center p-0 transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:hover:bg-transparent [&:disabled>svg]:opacity-35";

/** Liquid's add to cart: the text colour on the page colour, the accent in dark mode. */
export const ADD_TO_CART_CLASS =
  "h-12 min-w-40 flex-1 justify-center bg-foreground px-3 leading-tight text-background hover:bg-foreground/85 theme-dark:bg-brand theme-dark:text-brand-foreground theme-dark:hover:bg-brand/90";

/**
 * "Add to cart — $240.00" on one line: where the price does not fit beside the label it wraps onto a
 * second line that the box clips, so it shows only where there is room and stays in the accessible name.
 */
export function AddToCartLabel({ label, price }: { label: string; price?: string }) {
  return (
    <span className="flex h-[1lh] flex-wrap justify-center gap-x-[0.3em] overflow-hidden">
      <span>{label}</span>
      {price ? <span>— {price}</span> : null}
    </span>
  );
}

interface BuyButtonsFallbackProps {
  buyItNow: boolean;
  /** Hides Buy it now while keeping its space, as an unavailable product does. */
  buyItNowHidden?: boolean;
  /** Null draws an empty button, for a selection that may still change the label. */
  label: string | null;
  lowStock?: ReactNode;
  /** The default variant's price, for the label. */
  price: Money | undefined;
  quantityPicker: boolean;
  /** Adds the price to the label; only true when every variant costs the same. */
  showPrice?: boolean;
}

/** The buy block's exact geometry, inert, for fallbacks that render before the selected variant is known. */
export function BuyButtonsFallback({
  buyItNow,
  buyItNowHidden = false,
  label,
  lowStock,
  price,
  quantityPicker,
  showPrice = false,
}: BuyButtonsFallbackProps) {
  return (
    <div className={BUY_BLOCK_CLASS}>
      <div className={BUY_BUTTONS_CLASS}>
        <div className={BUY_ROW_GROUP_CLASS}>
          {lowStock}
          <div className={BUY_ROW_CLASS}>
            {quantityPicker ? (
              <div aria-hidden="true" className={QUANTITY_CLASS}>
                <span className="flex items-center justify-center [&>svg]:opacity-35">
                  <MinusIcon className="size-4 shrink-0" />
                </span>
                <span className="flex items-center justify-center text-sm font-medium tabular-nums">
                  1
                </span>
                <span className="flex items-center justify-center">
                  <PlusIcon className="size-4 shrink-0" />
                </span>
              </div>
            ) : null}
            <div
              className={cn(
                buttonVariants(),
                ADD_TO_CART_CLASS,
                "pointer-events-none hover:bg-foreground theme-dark:hover:bg-brand",
              )}
            >
              {label ? (
                <AddToCartLabel
                  label={label}
                  price={
                    showPrice && price && label === "Add to Cart" ? formatPrice(price) : undefined
                  }
                />
              ) : null}
            </div>
          </div>
        </div>
        {buyItNow ? (
          <div
            aria-hidden="true"
            className={cn(BUY_IT_NOW_CLASS, "pointer-events-none", buyItNowHidden && "invisible")}
          >
            Buy it now
          </div>
        ) : null}
      </div>
    </div>
  );
}

const BUY_NOW_FAILED = "We couldn't start checkout. Please try again.";

async function startBuyNowCheckout(line: {
  merchandiseId: string;
  quantity: number;
}): Promise<{ checkoutUrl: string } | { error: string }> {
  try {
    const response = await fetch(BUY_NOW_API_PATH, {
      body: JSON.stringify(line),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    const body = (await response.json().catch(() => null)) as {
      checkoutUrl?: unknown;
      error?: { message?: unknown };
    } | null;
    if (response.ok && typeof body?.checkoutUrl === "string")
      return { checkoutUrl: body.checkoutUrl };
    return {
      error: typeof body?.error?.message === "string" ? body.error.message : BUY_NOW_FAILED,
    };
  } catch {
    return { error: BUY_NOW_FAILED };
  }
}
