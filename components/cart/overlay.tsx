"use client";

import { Loader2, XIcon } from "lucide-react";

import { Link } from "@/components/ui/link";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { isSameTabLinkClick } from "@/lib/cart";
import { useCart } from "@/lib/cart/client";

import { FreeShippingBar } from "./cart-extras";
import { useCartDrawer } from "./context";
import { CartEmptyState } from "./empty-state";
import { CartLineItems } from "./line-item";
import { CartDrawerTotals, CartSummary } from "./summary";
import { CartWarnings } from "./warnings";

function CartCountInline() {
  const count = useCart((state) => state.data.totalQuantity);
  if (count === 0) return null;
  return <span className="font-sans text-sm text-muted-foreground"> ({count})</span>;
}

interface CartOverlayProps {
  description: string;
  title: string;
}

export function CartOverlay({ description, title }: CartOverlayProps) {
  const { finalFocus, isOverlayOpen, setOverlayOpen } = useCartDrawer();

  return (
    <Sheet open={isOverlayOpen} onOpenChange={setOverlayOpen}>
      <SheetContent
        closeButton={false}
        className="gap-0 bg-background p-0"
        finalFocus={finalFocus}
        overlayClassName="bg-foreground/45"
        side="right"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-6 py-5">
          <SheetTitle className="font-heading text-xl leading-tight font-normal">
            {title}
            <CartCountInline />
          </SheetTitle>
          <SheetClose
            aria-label="Close cart"
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-surface"
          >
            <XIcon className="size-4.5" />
          </SheetClose>
        </div>
        <SheetDescription className="sr-only">{description}</SheetDescription>
        <OverlayContent />
      </SheetContent>
    </Sheet>
  );
}

function OverlayContent() {
  const cart = useCart((state) => state.data);
  const isLoading = useCart((state) => state.loading);
  const { setOverlayOpen } = useCartDrawer();
  if (isLoading && cart.lines.nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center gap-2.5" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading cart…
      </div>
    );
  }
  if (cart.lines.nodes.length === 0) {
    return (
      <div className="flex h-full flex-col px-6 py-4">
        <CartWarnings />
        <CartEmptyState
          heading="h3"
          onContinue={(event) => {
            if (isSameTabLinkClick(event, { isPortalled: false, target: null })) {
              setOverlayOpen(false);
            }
          }}
        />
      </div>
    );
  }
  return (
    // The drawer lives in the root layout, so a product link inside it would otherwise leave it covering the new page.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Delegated from the links, which handle their own keys.
    <div
      // Too short for pinned totals under a scrolling list: the drawer scrolls as one, Checkout last.
      className="flex min-h-0 flex-1 flex-col overscroll-contain [@media(max-height:36rem)]:overflow-y-auto"
      // Capture phase: Next's Link prevents the default during bubbling, which would hide a plain click.
      onClickCapture={(event) => {
        const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
        const link = anchor && {
          // React events bubble through portals, but the DOM does not.
          isPortalled: !event.currentTarget.contains(anchor),
          target: anchor.getAttribute("target"),
        };
        if (isSameTabLinkClick(event, link)) setOverlayOpen(false);
      }}
    >
      <FreeShippingBar cart={cart} className="mx-6 shrink-0 border-b border-border py-4" />
      <div className="grid flex-1 content-start overflow-y-auto overscroll-contain px-6 py-4 [@media(max-height:36rem)]:flex-none [@media(max-height:36rem)]:overflow-visible">
        <div>
          <CartWarnings />
          <CartLineItems lines={cart.lines.nodes} />
        </div>
        <CartSummary cart={cart} variant="drawer" />
      </div>
      <footer className="grid shrink-0 gap-3 border-t border-border px-6 py-5">
        <CartDrawerTotals cart={cart} />
        <Link
          className="text-center text-xs text-muted-foreground underline underline-offset-3 transition-colors hover:text-foreground"
          href="/cart"
        >
          View cart
        </Link>
      </footer>
    </div>
  );
}
