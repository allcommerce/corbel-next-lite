"use client";

import type { CartData } from "@shopify/hydrogen";
import { cn } from "cn";
import { Loader2, LockIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Price } from "@/components/product/price";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { orderDiscounts } from "@/lib/cart";
import { useCart, useCheckout } from "@/lib/cart/client";
import type { Cart } from "@/lib/cart/types";
import { shopConfig } from "@/lib/config";
import { formatPrice } from "@/lib/money";

import {
  CartCollapsible,
  giftWrapKey,
  GiftWrapOption,
  OrderNote,
  orderNoteKey,
  OrderNoteStatus,
} from "./cart-extras";
import { DiscountForm } from "./discount-form";

const TAXES_NOTE = shopConfig.pdp.taxesIncluded
  ? "Tax included. Shipping calculated at checkout."
  : "Shipping calculated at checkout";

interface CartSummaryProps {
  cart: Cart;
  /** `page`: Liquid's Order Summary card; `drawer`: the drawer's extras, then its totals footer. */
  variant: "drawer" | "page";
}

export function CartSummary({ cart, variant }: CartSummaryProps) {
  return variant === "page" ? <OrderSummaryCard cart={cart} /> : <DrawerExtras cart={cart} />;
}

function OrderSummaryCard({ cart }: { cart: Cart }) {
  return (
    <div className="grid gap-6 rounded-lg border border-border bg-surface p-6 shadow-[0_4px_20px_rgb(0_0_0/0.04)] min-[1025px]:sticky min-[1025px]:top-30 dark:shadow-[0_4px_20px_rgb(0_0_0/0.2)]">
      <div className="grid gap-5">
        <h2
          className="border-b border-border pb-4 font-heading text-2xl leading-[1.15] font-normal"
          id="cart-summary-heading"
        >
          Order Summary
        </h2>
        <div className="grid gap-3">
          <div className="grid gap-2">
            <div>
              <SummaryRow label="Subtotal">
                <CartAmount amount={cart.cost.subtotalAmount} className="text-sm font-medium" />
              </SummaryRow>
              <OrderDiscountRows cart={cart} className="py-2 text-sm leading-[1.6]" />
              <SummaryRow label="Shipping">
                <span className="text-xs text-muted-foreground">Calculated at checkout</span>
              </SummaryRow>
              <CartExtras cart={cart} noteLabel="Order note" />
              <div
                aria-label="Total"
                className="flex items-baseline justify-between gap-3 border-t border-border pt-4 pb-3 text-lg font-medium"
                role="group"
              >
                <span>Total</span>
                <CartAmount amount={cart.cost.totalAmount} className="text-lg font-medium" />
              </div>
            </div>
            <p className="text-center text-xs leading-[1.4] text-muted-foreground">{TAXES_NOTE}</p>
          </div>
          <CartCheckout />
          <Link
            className="py-2 text-center text-xs leading-[1.6] text-muted-foreground underline underline-offset-3 transition-colors hover:text-foreground"
            href="/collections/all"
          >
            Continue shopping
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-border pt-5 text-xs leading-[1.6] tracking-[0.02em] text-muted-foreground">
        <LockIcon aria-hidden="true" className="size-5 shrink-0 opacity-50" />
        <span>Secure Checkout</span>
      </div>
    </div>
  );
}

/** Liquid's order discount rows: each discount's title and the amount it takes off, between Subtotal and Total. */
function OrderDiscountRows({ cart, className }: { cart: Cart; className: string }) {
  const discounts = orderDiscounts(cart.lines.nodes);
  if (discounts.length === 0) return null;
  return (
    <ul aria-label="Discounts">
      {discounts.map((discount) => (
        <li
          className={cn("flex items-center justify-between gap-3", className)}
          key={discount.title}
        >
          <span>{discount.title}</span>
          <span className="shrink-0 font-medium text-positive">
            <span aria-hidden="true">&minus;</span>
            <span className="sr-only">Minus </span>
            {formatPrice(discount.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DrawerExtras({ cart }: { cart: Cart }) {
  return (
    <div>
      <CartExtras cart={cart} noteLabel="Add a note to your order" />
    </div>
  );
}

/** Gift wrap, discount code and order note, each a ruled row as in Liquid's cart. */
function CartExtras({ cart, noteLabel }: { cart: Cart; noteLabel: string }) {
  return (
    <>
      {/* Keys follow the confirmed cart, so a change made in the drawer resets the page's copy too. */}
      <GiftWrapOption cart={cart} key={giftWrapKey(cart)} />
      <CartCollapsible defaultOpen={cart.discountCodes.length > 0} label="Discount code">
        <DiscountForm cart={cart} />
      </CartCollapsible>
      {shopConfig.cart.note.isEnabled && (
        <CartCollapsible defaultOpen={Boolean(cart.note)} label={noteLabel}>
          <OrderNote cart={cart} key={orderNoteKey(cart)} label={noteLabel} />
          <OrderNoteStatus />
        </CartCollapsible>
      )}
    </>
  );
}

function SummaryRow({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm leading-[1.6]">
      <span>{label}</span>
      {children}
    </div>
  );
}

/** The drawer's totals footer, as Liquid's: subtotal, any order discounts and the total they leave, then checkout. */
export function CartDrawerTotals({ cart }: { cart: Cart }) {
  const hasDiscounts = orderDiscounts(cart.lines.nodes).length > 0;
  return (
    <>
      <div className="grid gap-5">
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <CartAmount amount={cart.cost.subtotalAmount} className="text-sm font-medium" />
          </div>
          <OrderDiscountRows cart={cart} className="text-sm text-muted-foreground" />
          {hasDiscounts && (
            <div
              aria-label="Total"
              className="flex items-center justify-between gap-4 border-t border-border pt-3 text-base"
              role="group"
            >
              <span>Total</span>
              <CartAmount amount={cart.cost.totalAmount} className="text-base font-medium" />
            </div>
          )}
        </div>
        <p className="text-center text-xs text-brand">{TAXES_NOTE}</p>
      </div>
      <CartCheckout />
    </>
  );
}

function CartAmount({
  amount,
  className,
}: {
  amount: CartData["cost"]["totalAmount"] | undefined;
  className?: string;
}) {
  const isCostPending = useCart((state) =>
    Boolean(state.loading || state.pending.cost || state.revalidating),
  );
  if (isCostPending || !amount?.currencyCode) {
    return (
      <span aria-busy="true" className={cn(className, "text-muted-foreground")}>
        Updating…
      </span>
    );
  }
  return (
    <Price
      amount={amount.amount}
      className={cn("font-sans tracking-normal", className)}
      currencyCode={amount.currencyCode}
    />
  );
}

/** Estimated total with the taxes note, for surfaces outside the cart page and drawer. */
export function CartTotal({ cart }: { cart: CartData }) {
  return (
    <div aria-label="Estimated total" className="grid gap-1" role="group">
      <div className="flex items-baseline justify-between text-base text-foreground">
        <span>Estimated total</span>
        <CartAmount amount={cart.cost.totalAmount} className="text-xl font-medium" />
      </div>
      <p className="text-xs text-muted-foreground">Taxes and shipping calculated at checkout.</p>
    </div>
  );
}

export function CartCheckout() {
  const {
    checkoutError,
    checkoutErrorId,
    handleCheckout,
    isCheckingOut,
    isCheckoutDisabled,
    isUpdatingCart,
  } = useCheckout();
  return (
    <div className="grid gap-2.5">
      <Button
        aria-busy={isCheckingOut || isUpdatingCart || undefined}
        aria-describedby={checkoutError ? checkoutErrorId : undefined}
        className="h-12 w-full justify-center hover:opacity-88 hover:shadow-none motion-safe:hover:translate-y-0"
        disabled={isCheckoutDisabled}
        onClick={handleCheckout}
        type="button"
      >
        {isCheckingOut || isUpdatingCart ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : null}
        {isCheckingOut ? "Redirecting..." : isUpdatingCart ? "Updating cart..." : "Checkout"}
      </Button>
      {checkoutError ? (
        <p className="text-xs text-destructive" id={checkoutErrorId} role="alert">
          {checkoutError}
        </p>
      ) : null}
    </div>
  );
}
