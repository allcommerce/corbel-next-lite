import { cn } from "cn";
import Image from "next/image";
import type { ComponentProps } from "react";

import { Price } from "@/components/product/price";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { formatCardPrice, showsCardCompareAt } from "@/lib/product";

import { BadgeUntil } from "./badge-until";

// Liquid trims each text row to cap height and baseline, so the row gaps are the space the eye sees.
const TRIM = "[text-box:trim-both_cap_alphabetic]";

const IMAGE_MOTION =
  "[transition:opacity_300ms_cubic-bezier(0.16,1,0.3,1),scale_300ms_cubic-bezier(0.2,0,0.2,1)] group-hover/card:scale-[1.04] motion-reduce:[transition:opacity_300ms_cubic-bezier(0.16,1,0.3,1)] motion-reduce:group-hover/card:scale-100";

function ProductCard({ className, children, ...props }: ComponentProps<"article">) {
  return (
    <article
      data-slot="product-card"
      className={cn("group/card relative flex flex-col h-full overflow-clip", className)}
      {...props}
    >
      {children}
    </article>
  );
}

function ProductCardImageContainer({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="product-card-image-container"
      className={cn("flex flex-col", className)}
      {...props}
    >
      {children}
    </div>
  );
}

interface ProductCardImageProps {
  alt: string;
  badge?: string;
  /** ISO date the badge stops showing (the New badge); the sold-out badge ignores it. */
  badgeUntil?: string;
  badgeTone?: "neutral" | "sale";
  className?: string;
  height?: number;
  hoverSrc?: string | null;
  loading?: "eager" | "lazy";
  outOfStock?: boolean;
  outOfStockText?: string;
  src?: string | null;
  width?: number;
}

function ProductCardImage({
  alt,
  badge,
  badgeTone = "neutral",
  badgeUntil,
  className,
  height,
  hoverSrc,
  loading = "lazy",
  outOfStock = false,
  outOfStockText,
  src,
  width,
}: ProductCardImageProps) {
  const badgeSpan = (outOfStock || badge) && (
    <span
      data-slot="product-card-badge"
      data-tone={outOfStock ? "muted" : badgeTone}
      // Liquid's --scheme-sale and --scheme-sale-text, light then dark; the app has no sale colour token.
      className="absolute top-3 left-3 rounded-full bg-foreground px-2.5 py-1 text-[0.625rem] leading-[1.2] font-medium tracking-[0.08em] text-background uppercase data-[tone=muted]:bg-border data-[tone=muted]:text-muted-foreground data-[tone=sale]:bg-[#7A6548] data-[tone=sale]:text-[#FAFAF8] theme-dark:data-[tone=sale]:bg-[#C2A079] theme-dark:data-[tone=sale]:text-[#141312]"
    >
      {outOfStock ? outOfStockText : badge}
    </span>
  );
  return (
    <div
      data-slot="product-card-image"
      className={cn("relative aspect-3/4 overflow-hidden rounded-media bg-muted", className)}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          {...(width && height ? { height, width } : { fill: true })}
          className={cn(
            "absolute inset-0 size-full object-cover data-[sold-out=true]:opacity-70",
            IMAGE_MOTION,
          )}
          data-sold-out={outOfStock}
          loading={loading}
          sizes="100vw"
        />
      ) : (
        <ImagePlaceholder className="size-full" />
      )}
      {src && hoverSrc ? (
        // Only devices that hover load and show the second image.
        <Image
          alt=""
          className={cn(
            "absolute inset-0 hidden size-full object-cover opacity-0 group-hover/card:opacity-100 pointer-fine:block",
            IMAGE_MOTION,
          )}
          fill
          loading="lazy"
          sizes="100vw"
          src={hoverSrc}
        />
      ) : null}
      {badgeSpan &&
        (outOfStock || !badgeUntil ? (
          badgeSpan
        ) : (
          <BadgeUntil until={badgeUntil}>{badgeSpan}</BadgeUntil>
        ))}
    </div>
  );
}

function ProductCardContent({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="product-card-content"
      className={cn(
        "flex flex-1 flex-col gap-4 pt-5 group-data-[layout=collection]/card:px-1",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function ProductCardVendor({ className, children, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-card-row="1"
      data-slot="product-card-vendor"
      className={cn(
        "block overflow-clip text-xs leading-[1.6] tracking-[0.04em] text-ellipsis whitespace-nowrap text-muted-foreground [overflow-clip-margin:0.3em]",
        TRIM,
        className,
      )}
      {...props}
    >
      {children}
    </p>
  );
}

function ProductCardTitle({ className, children, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      data-card-row="2"
      data-slot="product-card-title"
      className={cn(
        // The 0.3em padding, taken back by the margin, keeps descenders inside the clamp's clip.
        "-my-[0.3em] line-clamp-2 max-h-[calc(1lh+1cap+0.6em)] py-[0.3em] font-(family-name:--font-corbel-heading) text-base leading-[1.4] font-normal tracking-[-0.01em] text-balance text-foreground wrap-anywhere group-data-[layout=collection]/card:font-sans group-data-[layout=collection]/card:text-sm",
        TRIM,
        className,
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

interface ProductCardPriceProps {
  amount: string;
  currencyCode: string;
  maxAmount?: string;
  compareAtAmount?: string;
  compareAtCurrencyCode?: string;
  className?: string;
}

function ProductCardPrice({
  amount,
  currencyCode,
  maxAmount,
  compareAtAmount,
  compareAtCurrencyCode,
  className,
}: ProductCardPriceProps) {
  const price = { amount, currencyCode };
  const maxPrice = maxAmount != null ? { amount: maxAmount, currencyCode } : undefined;
  const showCompareAt = showsCardCompareAt(price, maxPrice, compareAtAmount);
  return (
    <div data-card-row="3" data-slot="product-card-price" className={cn(className)}>
      {/* Liquid's .price leading; a text-* size brings its own, so each row sets it. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-4">
        <span className={cn("text-sm leading-[1.4] font-medium text-foreground", TRIM)}>
          {formatCardPrice(price, maxPrice)}
        </span>
        {showCompareAt && compareAtAmount && compareAtCurrencyCode ? (
          <Price
            amount={compareAtAmount}
            currencyCode={compareAtCurrencyCode}
            className={cn(
              "font-sans text-xs leading-[1.4] tracking-normal text-muted-foreground line-through",
              TRIM,
            )}
          />
        ) : null}
      </div>
    </div>
  );
}

// The card's own geometry (image ratio, the content rows at their line heights) in muted blocks, so nothing moves when products stream in.
function ProductCardSkeleton({
  className,
  showVendor = true,
}: {
  className?: string;
  showVendor?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      data-slot="product-card-skeleton"
      className={cn("flex flex-col overflow-hidden", className)}
    >
      <div className="aspect-3/4 animate-pulse rounded-media bg-muted motion-reduce:animate-none" />
      <div data-slot="product-card-content" className="flex flex-col gap-4 pt-5">
        {showVendor ? <SkeletonLine className="w-1/4 text-xs" row="1" /> : null}
        <SkeletonLine className="w-3/4 text-sm" row="2" />
        <SkeletonLine className="w-1/3 text-sm" row="3" />
      </div>
    </div>
  );
}

// DM Sans' cap height is 0.7em, the height text-box trim leaves each row.
function SkeletonLine({ className, row }: { className: string; row: string }) {
  return (
    <div
      data-card-row={row}
      className={cn(
        "h-[0.7em] animate-pulse rounded-xs bg-muted motion-reduce:animate-none",
        className,
      )}
    />
  );
}

export {
  ProductCard,
  ProductCardContent,
  ProductCardImage,
  ProductCardImageContainer,
  ProductCardPrice,
  ProductCardSkeleton,
  ProductCardTitle,
  ProductCardVendor,
};
