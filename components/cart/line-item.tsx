"use client";

import type { CartFormRegister, CartLine as HydrogenCartLine } from "@shopify/hydrogen";
import { cn } from "cn";
import { MinusIcon, PlusIcon, TrashIcon } from "lucide-react";
import Image from "next/image";
import { useLayoutEffect, useRef } from "react";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { planChargeNote, removedLineFocusIndex } from "@/lib/cart";
import { isFocusLost, useCart, useFocusWithin } from "@/lib/cart/client";
import type { CartLine } from "@/lib/cart/types";
import { formatPrice } from "@/lib/money";

import { CartLineForm } from "./line-form";
import { CartWarnings } from "./warnings";

interface CartLineItemsProps {
  lines: CartLine[];
  /** `page`: Liquid's four-column cart table; `drawer`: the compact rows of the cart drawer. */
  variant?: CartLineVariant;
}

type CartLineVariant = "drawer" | "page";

export function CartLineItems({ lines, variant = "drawer" }: CartLineItemsProps) {
  const keys = getLineRowKeys(lines);
  const { isInside, ref } = useFocusWithin<HTMLUListElement>();
  const previousKeys = useRef(keys);
  // The drawer's focus scope keeps focus; on the page a removed line would drop it to body.
  useLayoutEffect(() => {
    const target = removedLineFocusIndex(previousKeys.current, keys);
    previousKeys.current = keys;
    if (variant !== "page" || target === null || !isInside.current || !isFocusLost()) return;
    const row = ref.current?.children[target];
    const control =
      row?.querySelector<HTMLElement>('[data-slot="cart-line-quantity"]:not(:disabled)') ??
      row?.querySelector<HTMLElement>("a[href]:not([tabindex='-1']), button:not(:disabled)");
    control?.focus();
  });
  return (
    <ul aria-label="Cart items" ref={ref}>
      {lines.map((line, index) => (
        <CartLineItem key={keys[index]} item={line} variant={variant} />
      ))}
    </ul>
  );
}

// Shopify replaces a new line's `optimistic:` ID on confirmation, so rows key by the identity Hydrogen matches lines on.
function getLineRowKeys(lines: CartLine[]) {
  const keys = lines.map((line) =>
    JSON.stringify([
      line.merchandise?.id ?? line.id,
      line.sellingPlanAllocation?.sellingPlan.id ?? null,
      (line.attributes ?? []).map(({ key, value }) => JSON.stringify([key, value])).sort(),
    ]),
  );
  return keys.map((key, index) =>
    keys.indexOf(key) === keys.lastIndexOf(key) ? key : lines[index].id,
  );
}

interface CartLineItemProps {
  item: CartLine;
  variant: CartLineVariant;
}

const STEPPER_BUTTON =
  "flex w-7.5 cursor-pointer items-center justify-center p-0 transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:hover:bg-transparent [&:disabled>svg]:opacity-35";

function CartLineItem({ item, variant }: CartLineItemProps) {
  const isPending = useCart((state) => state.pending.lines.has(item.id));
  const isCostPending = useCart((state) =>
    Boolean(state.pending.cost || state.revalidating || state.pending.lines.has(item.id)),
  );
  const { cost, merchandise, quantity } = item;
  const instructions = "instructions" in item ? item.instructions : undefined;
  const canUpdateQuantity = !(
    instructions &&
    typeof instructions === "object" &&
    "canUpdateQuantity" in instructions &&
    instructions.canUpdateQuantity === false
  );
  const canRemove = !(
    instructions &&
    typeof instructions === "object" &&
    "canRemove" in instructions &&
    instructions.canRemove === false
  );
  const components = (item as HydrogenCartLine).lineComponents ?? [];
  const isOptimistic = item.id.startsWith("optimistic:");
  const currencyCode = cost.totalAmount.currencyCode;
  const lineTotal = Number(cost.totalAmount.amount);
  const finalUnitPrice = quantity > 0 ? lineTotal / quantity : 0;
  const sellingUnitPrice = Number(cost.amountPerQuantity.amount);
  const compareAtUnitPrice = Number(cost.compareAtAmountPerQuantity?.amount ?? 0);
  const originalUnitPrice =
    finalUnitPrice < sellingUnitPrice ? sellingUnitPrice : compareAtUnitPrice;
  const title = merchandise?.product.title || "Cart item";
  const variantLabel = merchandise?.selectedOptions?.length
    ? merchandise.selectedOptions
        .filter((option) => option.value !== "Default Title")
        .map((option) => option.value)
        .join(" · ")
    : "";
  const lineName = variantLabel ? `${title}, ${variantLabel}` : title;
  const href = merchandise?.product.handle ? `/products/${merchandise.product.handle}` : undefined;
  const image = merchandise?.image;
  const price = (amount: number) => formatPrice({ amount: String(amount), currencyCode });
  const chargeNote = planChargeNote(item.sellingPlanAllocation, quantity);
  const isPage = variant === "page";
  const isPriceShown = !isCostPending && Boolean(currencyCode);

  const thumbnail = (
    <div
      className={cn(
        "relative shrink-0 self-start overflow-hidden bg-foreground/6",
        isPage
          ? "size-18 rounded-lg min-[481px]:size-22 min-[769px]:size-25"
          : "size-18 rounded-lg",
      )}
    >
      {image?.url ? (
        <Image
          alt={image.altText || title}
          className="object-cover"
          fill
          sizes="100vw"
          src={image.url}
        />
      ) : (
        <ImagePlaceholder className="size-full" />
      )}
    </div>
  );

  const info = (
    <div className={cn("grid min-w-0 content-start", isPage ? "gap-0.5" : "gap-1")}>
      {href ? (
        <Link
          className="text-sm leading-[1.4] font-medium wrap-anywhere text-foreground transition-colors hover:text-muted-foreground max-[479px]:line-clamp-2"
          href={href}
        >
          <h3>{title}</h3>
        </Link>
      ) : (
        <h3 className="text-sm leading-[1.4] font-medium text-foreground">{title}</h3>
      )}
      {isPage ? (
        <p className="flex flex-wrap items-center gap-1 text-xs leading-[1.6] text-muted-foreground">
          {variantLabel ? (
            <>
              {variantLabel}
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
            </>
          ) : null}
          {currencyCode ? price(sellingUnitPrice) : null}
        </p>
      ) : variantLabel ? (
        <p className="text-xs text-muted-foreground">{variantLabel}</p>
      ) : null}
      {item.sellingPlanAllocation ? (
        <p className="text-xs font-medium text-brand">
          {item.sellingPlanAllocation.sellingPlan.name || "Subscription"}
        </p>
      ) : null}
      {chargeNote ? (
        <p className="text-xs text-foreground" data-slot="plan-charges">
          {chargeNote}
        </p>
      ) : null}
      {components.length ? (
        <div className="grid gap-1 pt-1">
          <p className="text-xs font-medium text-muted-foreground">Bundle Includes</p>
          <ul className="grid gap-0.5">
            {components.map((component) => (
              <li
                key={component.id}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <span className="truncate">
                  {component.merchandise?.product.title || "Bundle item"}
                </span>
                {component.quantity > 1 ? <span>×{component.quantity}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <CartWarnings lineId={item.id} />
    </div>
  );

  const total = (
    <div
      className={cn(
        "grid justify-items-end gap-1 text-end tabular-nums",
        isPage ? "self-center max-[769px]:flex-1" : "self-start pt-1",
      )}
    >
      {isPriceShown && originalUnitPrice > finalUnitPrice ? (
        <span className="text-xs text-muted-foreground line-through">
          {price(originalUnitPrice * quantity)}
        </span>
      ) : null}
      <span
        className="text-sm leading-[1.6] font-medium text-foreground data-[pending=true]:text-muted-foreground"
        data-pending={!isPriceShown}
      >
        {isPriceShown ? price(lineTotal) : "Updating…"}
      </span>
    </div>
  );

  const controls = (register: CartFormRegister) => (
    <>
      <div
        aria-label="Item quantity"
        className={cn(
          "inline-flex h-8 shrink-0 overflow-hidden rounded-lg border border-muted-foreground/80",
          isPage && "min-[769px]:justify-self-center",
        )}
        role="group"
      >
        <button
          {...register("decrease")}
          type="submit"
          aria-label={`Decrease quantity: ${lineName}`}
          className={STEPPER_BUTTON}
          // As Liquid's stepper (min 0): at 1 it empties the line, which Hydrogen's decrease intent removes.
          disabled={isOptimistic || !canUpdateQuantity || quantity <= (canRemove ? 0 : 1)}
        >
          <MinusIcon className="size-3.5 shrink-0" />
        </button>
        <input
          key={quantity}
          {...register("quantity", { interactive: true, value: quantity })}
          aria-label={`Quantity: ${lineName}`}
          data-slot="cart-line-quantity"
          className="w-10 bg-transparent text-center text-sm font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed"
          disabled={isOptimistic || !canUpdateQuantity}
          max={99}
          min={canRemove ? 0 : 1}
        />
        <button
          {...register("increase")}
          type="submit"
          aria-label={`Increase quantity: ${lineName}`}
          className={STEPPER_BUTTON}
          disabled={isOptimistic || !canUpdateQuantity || quantity >= 99}
        >
          <PlusIcon className="size-3.5 shrink-0" />
        </button>
      </div>
      <button
        {...register("remove")}
        type="submit"
        className={cn(
          "flex size-8 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40",
          isPage &&
            "rounded-full hover:bg-muted max-[769px]:size-11 min-[769px]:justify-self-center",
        )}
        disabled={isOptimistic || !canRemove}
        aria-label={`Remove item: ${lineName}`}
      >
        <TrashIcon className="size-4" />
      </button>
    </>
  );

  if (isPage) {
    return (
      <li
        aria-busy={isPending || undefined}
        aria-label={title}
        className="flex flex-wrap items-center border-b border-border py-5 max-[769px]:gap-x-3 max-[769px]:gap-y-4 min-[769px]:grid min-[769px]:grid-cols-[minmax(0,1fr)_140px_auto_100px] min-[769px]:gap-4"
      >
        {/* Liquid tops the title on the image's top edge, so a long line never pushes the image down. */}
        <div
          className="flex min-w-0 items-start gap-4 max-[769px]:w-full min-[769px]:gap-5"
          data-slot="cart-line-product"
        >
          {href ? (
            <Link
              aria-hidden="true"
              className="shrink-0 transition-opacity hover:opacity-85"
              href={href}
              tabIndex={-1}
            >
              {thumbnail}
            </Link>
          ) : (
            thumbnail
          )}
          {info}
        </div>
        <CartLineForm className="contents" lineId={item.id} minQuantity={canRemove ? 0 : 1}>
          {controls}
        </CartLineForm>
        {total}
      </li>
    );
  }

  return (
    <li
      aria-busy={isPending || undefined}
      aria-label={title}
      className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-start gap-3 border-b border-border py-4"
    >
      {href ? (
        <Link className="self-start transition-opacity hover:opacity-85" href={href}>
          {thumbnail}
        </Link>
      ) : (
        thumbnail
      )}
      <div className="grid min-w-0 gap-4">
        {info}
        <CartLineForm
          className="flex items-center gap-2"
          lineId={item.id}
          minQuantity={canRemove ? 0 : 1}
        >
          {controls}
        </CartLineForm>
      </div>
      {total}
    </li>
  );
}
