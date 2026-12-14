"use client";

import type { MouseEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { CartGlyph } from "@/components/ui/cart-glyph";
import { Link } from "@/components/ui/link";

interface CartEmptyStateProps {
  /** `h2`: the cart page's empty block under its title; `h3`: the drawer's compact one. */
  heading: "h2" | "h3";
  onContinue?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function CartEmptyState({ heading, onContinue }: CartEmptyStateProps) {
  if (heading === "h3") {
    return (
      <div
        className="flex h-full flex-col items-center justify-center gap-4 py-16 text-center"
        data-slot="cart-empty"
      >
        <CartGlyph className="size-10 text-border" />
        <h3 className="text-sm font-medium">Your cart is empty</h3>
        <p className="text-sm leading-[1.6] text-muted-foreground">
          Looks like you haven&apos;t added anything yet.
        </p>
        <Link
          className="inline-flex min-h-11 items-center text-sm underline underline-offset-3 transition-colors hover:text-muted-foreground"
          href="/collections/all"
          onClick={onContinue}
        >
          Continue shopping
        </Link>
      </div>
    );
  }
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-16 text-center min-[769px]:py-24"
      data-slot="cart-empty"
    >
      <CartGlyph className="size-12 text-border" />
      <h2
        className="font-heading text-2xl font-normal outline-none"
        data-slot="cart-empty-heading"
        tabIndex={-1}
      >
        Your cart is empty
      </h2>
      <p className="max-w-90 text-base leading-(--body-line-height) text-muted-foreground">
        Looks like you haven&apos;t added anything yet.
      </p>
      <Link
        className={buttonVariants({
          className:
            "h-12 border border-button px-6 hover:opacity-88 hover:shadow-none motion-safe:hover:translate-y-0",
        })}
        href="/collections/all"
        onClick={onContinue}
      >
        Continue shopping
      </Link>
    </div>
  );
}
