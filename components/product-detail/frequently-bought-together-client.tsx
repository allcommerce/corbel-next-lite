"use client";

import { cn } from "cn";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, MinusIcon, PlusIcon } from "lucide-react";
import NextImage from "next/image";
import { type MouseEvent, type ReactNode, useCallback, useId, useState } from "react";
import { flushSync } from "react-dom";

import { useCartDrawer } from "@/components/cart/context";
import { Button } from "@/components/ui/button";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import type { Image } from "@/lib/media/types";
import { formatPrice } from "@/lib/money";
import type { Money } from "@/lib/money/types";
import {
  buildFbtLines,
  defaultFbtSelection,
  drawsSwatches,
  FBT_MAX_QUANTITY,
  FBT_OPTION_GEOMETRY,
  fbtOptionGroups,
  fbtOptionsFit,
  fbtSummary,
  findFbtVariant,
  selectFbtOption,
} from "@/lib/product";
import type { FbtProduct, ProductFormVariant, SelectedOptions } from "@/lib/product/types";

import { ADD_TO_CART_CLASS, AddToCartLabel } from "./buy-buttons";
import { ColorPicker } from "./color-picker";
import { OptionPicker } from "./option-picker";
import { usePdpSelection } from "./pdp-selection";
import { PRODUCT_SUBHEADING, SECTION_HEADING_TRIM } from "./product-section-classes";

type AddStatus = "added" | "failed" | "idle" | "pending";

interface FrequentlyBoughtTogetherFormProps {
  anchorImage: Image | null;
  autoSelect: boolean;
  fallbackVariant: ProductFormVariant | undefined;
  heading: string;
  products: FbtProduct[];
}

// Liquid's FBT cards: 130px wide scrolling on phones, 160px centred from 768px.
const CARD_ITEM_CLASS = "w-32.5 shrink-0 snap-start md:w-40";

const ADD_FAILED_MESSAGE = "We couldn't add these items to your cart. Please try again.";

function itemsLabel(count: number): string {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

export function FrequentlyBoughtTogetherForm({
  anchorImage,
  autoSelect,
  fallbackVariant,
  heading,
  products,
}: FrequentlyBoughtTogetherFormProps) {
  const headingId = useId();
  const { variant: storeVariant } = usePdpSelection();
  const { openOverlay } = useCartDrawer();
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      products.map((product) => [product.id, autoSelect && product.availableForSale]),
    ),
  );
  const [selections, setSelections] = useState<Record<string, SelectedOptions>>(() =>
    Object.fromEntries(products.map((product) => [product.id, defaultFbtSelection(product)])),
  );
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<AddStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [addedCount, setAddedCount] = useState(0);

  const anchor = storeVariant ?? fallbackVariant;
  const anchorPrice = anchor?.price;
  const anchorBlocked =
    !storeVariant ||
    !anchor?.availableForSale ||
    anchor.requiresBundleConfiguration ||
    anchor.requiresSellingPlan;

  const companions = products.map((product) => {
    const variant = findFbtVariant(product, selections[product.id] ?? {});
    const isAvailable = Boolean(variant?.availableForSale);
    return {
      included: Boolean(checked[product.id]) && isAvailable,
      product,
      quantity: quantities[product.id] ?? 1,
      variant,
    };
  });
  const includedItems = companions.flatMap(({ included, quantity, variant }) =>
    included && variant ? [{ id: variant.id, price: variant.price, quantity }] : [],
  );
  const { count, total } = fbtSummary(anchorPrice, includedItems);
  const isPending = status === "pending";

  async function addAll(event: MouseEvent<HTMLButtonElement>) {
    const trigger = event.currentTarget;
    if (!anchor || anchorBlocked || isPending) return;
    const updateCart = window.Shopify?.actions?.updateCart;
    setError(null);
    if (!updateCart) {
      setStatus("failed");
      setError(ADD_FAILED_MESSAGE);
      return;
    }
    const lines = buildFbtLines(anchor.id, includedItems);
    setStatus("pending");
    try {
      // Standard Actions sends every line in one cart request, and the cart store applies it from the event.
      const result = await updateCart({ lines });
      const userError = result.userErrors?.[0];
      if (userError) {
        setStatus("failed");
        setError(userError.message || ADD_FAILED_MESSAGE);
        return;
      }
      setAddedCount(count);
      setStatus("added");
      openOverlay(trigger);
    } catch {
      setStatus("failed");
      setError(ADD_FAILED_MESSAGE);
    }
  }

  // Liquid's hairline spans the window; an outset border image paints past the container without adding scroll width.
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-10 border-t border-border [border-image:linear-gradient(var(--color-border),var(--color-border))_1/1px_0_0/0_100vw] py-8 md:py-12"
      data-slot="frequently-bought-together"
    >
      <div className="grid min-w-0 gap-8 md:gap-14">
        <h2
          className={cn(
            PRODUCT_SUBHEADING,
            SECTION_HEADING_TRIM,
            "text-center leading-[1.15] text-foreground",
          )}
          id={headingId}
        >
          {heading}
        </h2>
        <FbtStrip count={products.length + 1}>
          <li className={CARD_ITEM_CLASS}>
            <FbtCard
              image={anchor?.image ?? anchorImage}
              included
              price={anchorPrice}
              title={anchor?.product.title ?? ""}
              unavailable={Boolean(anchor && !anchor.availableForSale)}
            />
          </li>
          {companions.map(({ included, product, quantity, variant }) => (
            <li className={CARD_ITEM_CLASS} key={product.id}>
              <FbtCard
                checkbox={
                  <input
                    aria-label={`Include ${product.title}`}
                    checked={included}
                    className="peer col-start-1 row-start-1 size-6 cursor-pointer appearance-none rounded-lg border-[1.5px] border-input bg-surface transition-colors hover:border-brand checked:border-brand checked:bg-brand disabled:cursor-not-allowed motion-reduce:transition-none"
                    disabled={!variant?.availableForSale || isPending}
                    onChange={(event) =>
                      setChecked((current) => ({
                        ...current,
                        [product.id]: event.target.checked,
                      }))
                    }
                    type="checkbox"
                  />
                }
                href={`/products/${product.handle}`}
                image={variant?.image ?? product.featuredImage}
                included={included}
                options={
                  <FbtOptions
                    disabled={isPending}
                    onSelect={(name, value) =>
                      setSelections((current) => ({
                        ...current,
                        [product.id]: selectFbtOption(
                          product,
                          current[product.id] ?? {},
                          name,
                          value,
                        ),
                      }))
                    }
                    product={product}
                    selected={selections[product.id] ?? {}}
                  />
                }
                price={variant?.price}
                quantity={
                  variant?.availableForSale ? (
                    <FbtQuantity
                      disabled={isPending}
                      onChange={(next) =>
                        setQuantities((current) => ({ ...current, [product.id]: next }))
                      }
                      title={product.title}
                      value={quantity}
                    />
                  ) : null
                }
                title={product.title}
                unavailable={!variant?.availableForSale}
                withPlus
              />
            </li>
          ))}
        </FbtStrip>
      </div>
      <div className="mx-auto grid w-full gap-4 md:max-w-100">
        <Button
          aria-busy={isPending || undefined}
          className={cn(ADD_TO_CART_CLASS, "w-full")}
          data-slot="fbt-add-all"
          disabled={anchorBlocked || isPending}
          onClick={addAll}
          type="button"
        >
          {isPending ? (
            "Adding to Cart..."
          ) : anchor && !anchor.availableForSale ? (
            "Sold out"
          ) : (
            <AddToCartLabel
              label={`Add ${itemsLabel(count)} to cart`}
              price={total ? formatPrice(total) : undefined}
            />
          )}
        </Button>
        <p aria-live="polite" className="sr-only" role="status">
          {status === "added" ? `Added ${itemsLabel(addedCount)} to your cart.` : ""}
        </p>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}

const FBT_ARROW_CLASS =
  "flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:not-aria-disabled:border-foreground hover:not-aria-disabled:bg-foreground hover:not-aria-disabled:text-background aria-disabled:cursor-default aria-disabled:opacity-40 motion-reduce:transition-none";

// Phones overflow from three 130px cards, which the server draws the arrows for; a strip that fits drops them.
const FBT_OVERFLOW_COUNT = 3;

/**
 * Liquid's phone strip: 130px cards 12px apart scroll under a fade, with previous and next under them; from 768px
 * the cards wrap across the window, centred, 29.2px apart: Liquid's 8px gaps either side of its 13.2px "+".
 */
function FbtStrip({ children, count }: { children: ReactNode; count: number }) {
  const listId = useId();
  const [strip, setStrip] = useState<HTMLUListElement | null>(null);
  const [edges, setEdges] = useState({
    atEnd: false,
    atStart: true,
    overflows: count >= FBT_OVERFLOW_COUNT,
  });
  const watchStrip = useCallback((element: HTMLUListElement | null) => {
    setStrip(element);
    if (!element) return;
    const update = () => {
      const start = Math.abs(element.scrollLeft);
      setEdges({
        atEnd: start + element.clientWidth >= element.scrollWidth - 2,
        atStart: start <= 2,
        overflows: element.scrollWidth > element.clientWidth + 16,
      });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  const page = (direction: -1 | 1) => {
    if (!strip || (direction === -1 ? edges.atStart : edges.atEnd)) return;
    const isRtl = getComputedStyle(strip).direction === "rtl";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollBy({
      behavior: reduce ? "auto" : "smooth",
      left: direction * (isRtl ? -1 : 1) * strip.clientWidth * 0.8,
    });
  };
  return (
    <div className="grid min-w-0">
      <div
        className="relative min-w-0 after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-10 after:bg-linear-to-r after:from-transparent after:to-background data-[at-end=true]:after:hidden md:after:hidden rtl:after:bg-linear-to-l"
        data-at-end={edges.atEnd || !edges.overflows}
      >
        <ul
          className="relative -mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter pt-2 pb-3 [scrollbar-width:none] md:flex-wrap md:justify-center md:gap-[29.2px] md:overflow-visible md:scroll-px-0 md:px-0 md:pb-2"
          id={listId}
          ref={watchStrip}
        >
          {children}
        </ul>
      </div>
      {edges.overflows ? (
        <div className="flex justify-center gap-3 pb-4 md:hidden" data-slot="fbt-arrows">
          <button
            aria-controls={listId}
            aria-disabled={edges.atStart}
            aria-label="Previous slide"
            className={FBT_ARROW_CLASS}
            onClick={() => page(-1)}
            type="button"
          >
            <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
          <button
            aria-controls={listId}
            aria-disabled={edges.atEnd}
            aria-label="Next slide"
            className={FBT_ARROW_CLASS}
            onClick={() => page(1)}
            type="button"
          >
            <ChevronRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

interface FbtCardProps {
  checkbox?: ReactNode;
  href?: string;
  image: Image | null;
  included: boolean;
  options?: ReactNode;
  price: Money | undefined;
  quantity?: ReactNode;
  title: string;
  unavailable: boolean;
  withPlus?: boolean;
}

// Liquid's card rhythm: image, 12px (8px on phones), title over price 4px apart, options 8px (4px) below, stepper at the foot.
function FbtCard({
  checkbox,
  href,
  image,
  included,
  options,
  price,
  quantity,
  title,
  unavailable,
  withPlus = false,
}: FbtCardProps) {
  const media = image ? (
    <NextImage
      alt={image.altText || title}
      className="object-cover"
      fill
      sizes="100vw"
      src={image.url}
    />
  ) : (
    <ImagePlaceholder className="size-full" />
  );
  return (
    <div
      className="flex h-full flex-col justify-between gap-4 data-[unavailable=true]:[&_[data-slot=fbt-controls]]:opacity-45"
      data-slot="fbt-card"
      data-unavailable={unavailable}
    >
      <div className="grid content-start gap-2 md:gap-3">
        <div className="relative">
          {withPlus ? (
            <PlusIcon
              aria-hidden="true"
              className="absolute top-1/2 -left-5.5 hidden size-4 -translate-y-1/2 text-muted-foreground md:block"
            />
          ) : null}
          <div
            className="relative aspect-square overflow-hidden rounded-media bg-muted transition-opacity data-[included=false]:opacity-45 motion-reduce:transition-none"
            data-included={included}
          >
            {href ? (
              <Link className="absolute inset-0 cursor-pointer" href={href}>
                {media}
              </Link>
            ) : (
              media
            )}
          </div>
          {checkbox ? (
            // The 24px box sits on the image's corner; its label reaches a 44px target.
            <label className="absolute -top-1.5 -left-1.5 z-10 grid size-6 place-items-center before:absolute before:-inset-2.5">
              {checkbox}
              <CheckIcon
                aria-hidden="true"
                className="pointer-events-none invisible col-start-1 row-start-1 size-3 text-surface peer-checked:visible"
                strokeWidth={1.5}
              />
            </label>
          ) : null}
        </div>
        <div className="grid gap-1 md:gap-2">
          <div className="grid gap-1">
            <span className="line-clamp-2 min-h-[2lh] text-xs leading-[1.3] font-medium text-foreground md:text-sm">
              {title}
            </span>
            {price ? (
              <span className="text-xs leading-[1.4] text-muted-foreground tabular-nums md:text-sm">
                {formatPrice(price)}
              </span>
            ) : null}
            {unavailable ? <span className="text-xs text-muted-foreground">Sold out</span> : null}
          </div>
          {options ? <div data-slot="fbt-controls">{options}</div> : null}
        </div>
      </div>
      {quantity}
    </div>
  );
}

interface FbtQuantityProps {
  disabled: boolean;
  onChange: (value: number) => void;
  title: string;
  value: number;
}

// Liquid's small stepper: 102x32 from 768px, the card's full width at a 46px touch height on phones.
function FbtQuantity({ disabled, onChange, title, value }: FbtQuantityProps) {
  const buttonClass =
    "flex cursor-pointer items-center justify-center transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:hover:bg-transparent [&:disabled>svg]:opacity-35";
  return (
    <div
      aria-label={`Quantity for ${title}`}
      className="grid h-11.5 w-full grid-cols-3 overflow-hidden rounded-lg border border-input md:h-8 md:w-25.5"
      data-slot="fbt-quantity"
      role="group"
    >
      <button
        aria-label={`Decrease quantity for ${title}`}
        className={buttonClass}
        disabled={disabled || value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        type="button"
      >
        <MinusIcon className="size-3.5" />
      </button>
      <span
        aria-live="polite"
        className="flex items-center justify-center text-xs font-medium tabular-nums"
        role="status"
      >
        {value}
      </span>
      <button
        aria-label={`Increase quantity for ${title}`}
        className={buttonClass}
        disabled={disabled || value >= FBT_MAX_QUANTITY}
        onClick={() => onChange(Math.min(FBT_MAX_QUANTITY, value + 1))}
        type="button"
      >
        <PlusIcon className="size-3.5" />
      </button>
    </div>
  );
}

interface FbtOptionsProps {
  disabled: boolean;
  onSelect: (name: string, value: string) => void;
  product: FbtProduct;
  selected: SelectedOptions;
}

// The product page's pickers at card size, inline where one group fits the card, else behind "Show options" as in Liquid.
function FbtOptions({ disabled, onSelect, product, selected }: FbtOptionsProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const groups = fbtOptionGroups(product, selected);
  if (groups.length === 0) return null;
  const fits = {
    md: fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.md),
    phone: fbtOptionsFit(groups, FBT_OPTION_GEOMETRY.phone),
  };
  // The toggle leaves the page as it opens, so focus moves on to the picked value.
  const open = () => {
    flushSync(() => setIsOpen(true));
    const pickers = document.getElementById(id);
    pickers?.querySelector<HTMLElement>('[aria-current="true"], a, button')?.focus();
  };
  return (
    <div className="grid *:col-start-1 *:row-start-1">
      <div
        className={cn(
          "grid gap-3",
          !isOpen && !fits.phone && "max-md:hidden",
          !isOpen && !fits.md && "md:hidden",
        )}
        id={id}
        inert={disabled}
      >
        {groups.map((option) =>
          drawsSwatches(option) ? (
            <ColorPicker card key={option.name} onSelectValue={onSelect} option={option} />
          ) : (
            <OptionPicker card key={option.name} onSelectValue={onSelect} option={option} />
          ),
        )}
      </div>
      {isOpen ? null : (
        <button
          aria-controls={id}
          aria-expanded={false}
          className={cn(
            "inline-flex min-h-6 cursor-pointer items-center self-start justify-self-start text-xs font-medium tracking-[0.04em] text-foreground uppercase underline decoration-1 underline-offset-3",
            fits.phone && "max-md:hidden",
            fits.md && "md:hidden",
          )}
          onClick={open}
          type="button"
        >
          Show options
        </button>
      )}
    </div>
  );
}
