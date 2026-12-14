"use client";

import { type ComponentProps, type ReactNode, useLayoutEffect, useRef } from "react";

import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { cartItemCountLabel, showsFreeShippingBar } from "@/lib/cart";
import { isFocusLost, useFocusWithin, useSuspenseCart } from "@/lib/cart/client";
import { shopConfig } from "@/lib/config";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";

import { FreeShippingBar, FreeShippingBarSkeleton } from "./cart-extras";
import { CartEmptyState } from "./empty-state";
import { CartLineItems } from "./line-item";
import { CartSummary } from "./summary";
import { CartWarnings } from "./warnings";

const BREADCRUMBS = [
  { href: "/", label: HOME_BREADCRUMB_LABEL },
  { href: "/cart", label: "Your Cart" },
];

export function CartPageContent() {
  const cart = useSuspenseCart((state) => state.data);
  const isEmpty = cart.totalQuantity === 0;
  const { isInside, ref } = useFocusWithin<HTMLDivElement>();
  const wasEmpty = useRef(isEmpty);
  // Removing the last line replaces the list, so focus moves to the empty state's heading instead of body.
  useLayoutEffect(() => {
    const isEmptied = isEmpty && !wasEmpty.current;
    wasEmpty.current = isEmpty;
    if (!isEmptied || !isInside.current || !isFocusLost()) return;
    ref.current?.querySelector<HTMLElement>('[data-slot="cart-empty-heading"]')?.focus();
  });

  if (isEmpty) {
    return (
      <CartPageFrame end="empty" intro={null} ref={ref}>
        <CartEmptyState heading="h2" />
      </CartPageFrame>
    );
  }

  return (
    <CartPageFrame
      ref={ref}
      intro={
        <p aria-atomic="true" aria-live="polite">
          {cartItemCountLabel(cart.totalQuantity)}
        </p>
      }
    >
      <CartPageLayout
        lead={
          <>
            <CartWarnings />
            <FreeShippingBar cart={cart} className={FREE_SHIPPING_LEAD} />
          </>
        }
        summary={<CartSummary cart={cart} variant="page" />}
      >
        <CartLineItems lines={cart.lines.nodes} variant="page" />
      </CartPageLayout>
    </CartPageFrame>
  );
}

const FREE_SHIPPING_LEAD = "border-b border-border pt-4 pb-5";

export function CartPageSkeleton() {
  return (
    <CartPageFrame aria-busy="true" data-route-skeleton intro={<Skeleton className="h-6 w-16" />}>
      <CartPageLayout
        lead={
          showsFreeShippingBar(shopConfig.cart.freeShipping) ? (
            <FreeShippingBarSkeleton className={FREE_SHIPPING_LEAD} />
          ) : null
        }
        summary={
          <div className="grid gap-4 rounded-lg border border-border bg-surface p-6">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        }
      >
        <ul>
          {[0, 1].map((index) => (
            <li
              key={index}
              className="flex flex-wrap items-center border-b border-border py-5 max-[769px]:justify-between max-[769px]:gap-y-4 min-[769px]:grid min-[769px]:grid-cols-[minmax(0,1fr)_140px_auto_100px] min-[769px]:gap-4"
            >
              <div className="flex min-w-0 items-center gap-4 max-[769px]:w-full min-[769px]:gap-5">
                <Skeleton className="size-18 shrink-0 rounded-lg min-[481px]:size-22 min-[769px]:size-25" />
                <div className="grid flex-1 gap-1">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
              <Skeleton className="h-8 w-25 rounded-lg min-[769px]:justify-self-center" />
              <Skeleton className="h-5 w-16 min-[769px]:justify-self-end" />
            </li>
          ))}
        </ul>
      </CartPageLayout>
    </CartPageFrame>
  );
}

// Liquid pads the cart section 40px at the bottom, scaled by --section-padding-scale (0.5 below 750px, 0.75 below 990px).
const PAGE_END = {
  empty: "pb-5 min-[750px]:pb-7.5 min-[990px]:pb-10",
  lines: "pb-4 min-[769px]:pb-8",
};

interface CartPageFrameProps extends ComponentProps<"div"> {
  end?: keyof typeof PAGE_END;
  /** The item count under the title; null on an empty cart, which Liquid leaves without one. */
  intro: ReactNode;
}

/**
 * Liquid's ruled page header: breadcrumb, title, item count, then a rule. Below 769px Liquid drops the column heads
 * and the space under the rule, so the first line follows it by its own padding.
 */
function CartPageFrame({ children, end = "lines", intro, ...props }: CartPageFrameProps) {
  return (
    <Page className={`pt-0 ${PAGE_END[end]}`} {...props}>
      <Container className="grid min-[769px]:gap-8">
        <header className="grid gap-6 border-b border-border pb-5 min-[750px]:pb-6 min-[990px]:pb-8">
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="grid gap-3">
            {/* The title's box starts on its cap line, so the gap above it is the ink gap under the breadcrumb. */}
            <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] font-normal tracking-[-0.01em] [text-box:trim-start_cap_alphabetic] not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]">
              Shopping Cart
            </h1>
            {intro ? <div className="text-base text-muted-foreground">{intro}</div> : null}
          </div>
        </header>
        {children}
      </Container>
    </Page>
  );
}

interface CartPageLayoutProps {
  children: ReactNode;
  /** Above the column labels: cart-wide warnings and the free shipping bar. */
  lead?: ReactNode;
  summary: ReactNode;
}

function CartPageLayout({ children, lead, summary }: CartPageLayoutProps) {
  return (
    <div className="grid gap-8 min-[1025px]:grid-cols-[minmax(0,1fr)_380px] min-[1025px]:gap-10">
      <section aria-labelledby="cart-items-heading" className="grid min-w-0 content-start gap-4">
        <h2 className="sr-only" id="cart-items-heading">
          Items
        </h2>
        {lead}
        <div className="grid">
          {/* Visual column labels only: each row names its own controls. */}
          <div
            aria-hidden="true"
            className="hidden grid-cols-[minmax(0,1fr)_140px_auto_100px] gap-4 border-b border-border pb-4 text-xs leading-[1.6] font-semibold tracking-[0.08em] text-muted-foreground uppercase min-[769px]:grid"
          >
            <span>Product</span>
            <span className="text-center">Quantity</span>
            <span className="text-end">Total</span>
          </div>
          {children}
        </div>
      </section>
      <aside aria-labelledby="cart-summary-heading" className="min-w-0">
        {summary}
      </aside>
    </div>
  );
}
