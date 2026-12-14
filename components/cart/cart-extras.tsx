"use client";

import type { CartData } from "@shopify/hydrogen";
import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { didNoteSave, getFreeShippingProgress, showsFreeShippingBar } from "@/lib/cart";
import { useCart, useCartForm } from "@/lib/cart/client";
import { shopConfig } from "@/lib/config";
import { formatPrice } from "@/lib/money";

const GIFT_WRAP_KEY = "Gift wrap";

export function FreeShippingBar({ cart, className }: { cart: CartData; className?: string }) {
  const { freeShipping } = shopConfig.cart;
  if (!showsFreeShippingBar(freeShipping)) return null;
  const progress = getFreeShippingProgress(cart.cost.subtotalAmount, freeShipping);
  if (!progress) return null;
  const remaining = formatPrice({
    amount: progress.remaining.toFixed(2),
    currencyCode: cart.cost.subtotalAmount.currencyCode,
  });
  return (
    <div className={cn("grid gap-2", className)} data-slot="free-shipping">
      <p className="text-sm">
        {progress.remaining > 0 ? (
          <>
            Spend <span className="font-medium">{remaining}</span> more for free shipping
          </>
        ) : (
          "Your order ships free"
        )}
      </p>
      <div
        aria-label="Progress to free shipping"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(progress.share * 100)}
        className="h-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className="h-full origin-left rounded-full bg-brand transition-transform duration-500 motion-reduce:transition-none"
          style={{ transform: `scaleX(${progress.share})` }}
        />
      </div>
    </div>
  );
}

/** The bar's line and track at their rendered heights, for the cart page skeleton. */
export function FreeShippingBarSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Skeleton className="h-5 w-56" />
      <Skeleton className="h-1 w-full rounded-full" />
    </div>
  );
}

// Prefixed so the two sibling keys never collide, as they did when both were empty.
export function giftWrapKey(cart: Pick<CartData, "attributes">): string {
  return `gift-wrap:${cart.attributes.map((attribute) => `${attribute.key}=${attribute.value}`).join("&")}`;
}

export function orderNoteKey(cart: Pick<CartData, "note">): string {
  return `note:${cart.note ?? ""}`;
}

// Shopify replaces every cart attribute on update, so the form resubmits the others unchanged.
export function GiftWrapOption({ cart }: { cart: CartData }) {
  const { formProps, register } = useCartForm();
  const isPending = useCart((state) => Boolean(state.pending.attributes));
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const others = cart.attributes.filter((attribute) => attribute.key !== GIFT_WRAP_KEY);
  const isWrapped = cart.attributes.some(
    (attribute) => attribute.key === GIFT_WRAP_KEY && attribute.value === "Yes",
  );
  const [checked, setChecked] = useState(isWrapped);
  if (!shopConfig.cart.giftWrap.isEnabled) return null;

  return (
    <form {...formProps()} ref={formRef}>
      {others.map((attribute) => (
        <input
          key={attribute.key}
          type="hidden"
          {...register("attributeValue", { key: attribute.key, value: attribute.value ?? "" })}
        />
      ))}
      {checked ? (
        <input
          type="hidden"
          {...register("attributeValue", { key: GIFT_WRAP_KEY, value: "Yes" })}
        />
      ) : null}
      <button {...register("attributes-update")} hidden ref={submitRef} type="submit" />
      <label className="flex cursor-pointer items-center gap-3 border-t border-border py-3 text-sm">
        <input
          checked={checked}
          className="size-4 cursor-pointer accent-(--brand)"
          disabled={isPending}
          onChange={(event) => {
            setChecked(event.target.checked);
            // Submit after React renders the hidden gift wrap input for the new state.
            // Hydrogen reads the intent from the submitter, so the hidden update button submits.
            requestAnimationFrame(() => formRef.current?.requestSubmit(submitRef.current));
          }}
          type="checkbox"
        />
        Add gift wrapping
      </label>
    </form>
  );
}

export function OrderNote({ cart, label }: { cart: CartData; label: string }) {
  const { formProps, register } = useCartForm();
  const isPending = useCart((state) => Boolean(state.pending.note));
  const [note, setNote] = useState(cart.note ?? "");
  if (!shopConfig.cart.note.isEnabled) return null;
  const isUnchanged = note === (cart.note ?? "");

  return (
    <form {...formProps()} className="grid gap-2">
      <textarea
        aria-label={label}
        // The drawer's extras sit in its scrolling body, so the note scrolls inside itself past a few lines.
        className="max-h-32 min-h-19.5 w-full resize-y rounded-lg border border-input bg-background p-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:border-foreground focus-visible:border-foreground"
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Any special instructions?"
        rows={3}
        {...register("note", { value: note })}
        value={note}
      />
      <button
        {...register("note-update")}
        className={CART_FIELD_BUTTON}
        disabled={isPending || isUnchanged}
        type="submit"
      >
        {isPending ? "Saving…" : "Save note"}
      </button>
    </form>
  );
}

/** Liquid's small outlined Apply button, shared by the discount and note fields. */
export const CART_FIELD_BUTTON =
  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center justify-self-start rounded-lg border border-border bg-transparent px-4 text-xs font-medium whitespace-nowrap text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-transparent disabled:hover:text-foreground";

/** A ruled row that opens a panel, marked + when closed and − when open, as Liquid's cart toggles. */
export function CartCollapsible({
  children,
  defaultOpen,
  label,
}: {
  children: ReactNode;
  defaultOpen: boolean;
  label: string;
}) {
  return (
    <details className="group border-t border-border" open={defaultOpen || undefined}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between py-3 text-sm leading-[1.6] [&::-webkit-details-marker]:hidden">
        {label}
        <span
          aria-hidden="true"
          className="text-xl leading-none text-muted-foreground group-open:text-foreground"
        >
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

// Lives outside OrderNote, which remounts with the saved note and would drop the message.
export function OrderNoteStatus() {
  const isPending = useCart((state) => state.pending.note);
  const networkErrorAt = useCart((state) => state.errors.networkUpdatedAt);
  const noteErrorAt = useCart((state) => state.errors.noteUpdatedAt);
  const [flight, setFlight] = useState({ isPending, startedAt: 0 });
  const [isSaved, setSaved] = useState(false);
  if (flight.isPending !== isPending) {
    setFlight({ isPending, startedAt: Math.max(networkErrorAt, noteErrorAt) });
    setSaved(
      !isPending && didNoteSave(flight.startedAt, { network: networkErrorAt, note: noteErrorAt }),
    );
  }

  useEffect(() => {
    if (!isSaved) return;
    const timer = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(timer);
  }, [isSaved]);

  if (!shopConfig.cart.note.isEnabled) return null;
  return (
    <p aria-live="polite" className="text-xs text-muted-foreground not-empty:pt-2" role="status">
      {isSaved ? "Note saved" : ""}
    </p>
  );
}
