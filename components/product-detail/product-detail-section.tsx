import { cn } from "cn";
import { type ReactNode, Suspense } from "react";

import { BuyButtons, BuyButtonsFallback } from "@/components/product-detail/buy-buttons";
import { ComplementaryProducts } from "@/components/product-detail/complementary-products";
import { FrequentlyBoughtTogether } from "@/components/product-detail/frequently-bought-together";
import { ProductOpenGraph } from "@/components/product-detail/open-graph";
import {
  PdpSelectionProvider,
  PdpSelectionPublisher,
} from "@/components/product-detail/pdp-selection";
import { ProductDescriptionSection } from "@/components/product-detail/product-description";
import { ProductDetailTabs } from "@/components/product-detail/product-detail-tabs";
import {
  ProductForm,
  ProductFormOptions,
  ProductFormPrice,
  StaticProductForm,
} from "@/components/product-detail/product-form";
import { ProductHighlights } from "@/components/product-detail/product-highlights";
import { ProductInfoOptions } from "@/components/product-detail/product-info";
import {
  ColorImageCarouselItems,
  ColorImageGrid,
  ProductMedia,
} from "@/components/product-detail/product-media";
import {
  CAROUSEL_SLIDE_CLASS,
  CAROUSEL_TRACK_CLASS,
  STACKED_GALLERY_CLASS,
} from "@/components/product-detail/product-media-classes";
import { ProductPrice, ProductPriceSpace } from "@/components/product-detail/product-price";
import { ProductShare } from "@/components/product-detail/product-share";
import { ProductSchema } from "@/components/product-detail/schema";
import { SkeletonLine } from "@/components/product-detail/skeleton-line";
import { StockNotice } from "@/components/product-detail/stock-notice";
import { TrustBadges } from "@/components/product-detail/trust-badges";
import { VariantSku, VariantTaxNote } from "@/components/product-detail/variant-meta";
import { BreadcrumbSchema } from "@/components/schema/breadcrumb-schema";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";
import { getRouteCommerceLocale } from "@/lib/params/server";
import {
  getSelectedColorImage,
  getSharedMedia,
  hasColorImagePartitioning,
  hasLowStockVariant,
  productShareLinks,
  taxNote,
  toProductFormInput,
  toStaticOptionGroups,
  withinDeadline,
} from "@/lib/product";
import { getFbtCompanions, getVariantStock } from "@/lib/product/server";
import type { ProductDetails, ProductVariant, SelectedOptions } from "@/lib/product/types";

// Liquid's breadcrumb to gallery: 24px at every width; the page's 40px section gap starts under the grid. Between
// 990 and 1024px the trail sits 6px lower: Liquid's top padding steps to 24px at 990px, its pull-up only at 1025px.
const PDP_TOP_CLASS = "grid gap-6 min-[990px]:max-[1025px]:pt-1.5";

// Liquid's product layout: media and info 1fr 1fr with a 40px gap from 750px, one column with 24px below.
const PDP_GRID_CLASS =
  "grid gap-6 min-[750px]:grid-cols-2 min-[750px]:items-start min-[750px]:gap-10";
// Liquid pins no media, and the info only above 1024px.
const PDP_MEDIA_CLASS = "min-w-0";
const PDP_INFO_CLASS =
  "grid min-w-0 gap-10 min-[750px]:pt-4 min-[1025px]:sticky min-[1025px]:top-20 min-[1025px]:z-20";
// Liquid's info rhythm: 8px vendor to title, 16px title to price, 24px between the blocks that follow.
const PDP_MAIN_CLASS = "grid gap-4";
const PDP_HEADER_CLASS = "grid gap-2";
const PDP_BLOCKS_CLASS = "grid gap-6";
// The options' own groups end on Liquid's 16px or 24px (ProductInfoOptions productPage), the buy block 16px under them.
const PDP_OPTIONS_BUY_CLASS = "grid gap-4";
const PDP_VENDOR_CLASS =
  "text-xs leading-[1.6] font-medium tracking-[0.1em] text-muted-foreground uppercase";
// Important: the unlayered heading rule in corbel-theme.css sets every heading's line-height to 1.2.
const PDP_TITLE_CLASS =
  "font-heading text-[clamp(2rem,3vw,2.5rem)] leading-[1.12] font-normal text-balance wrap-anywhere text-foreground";
const PDP_PRICE_BLOCK_CLASS = "grid gap-1 border-b border-border pb-6";
const PDP_TAX_NOTE_CLASS = "text-xs text-muted-foreground";
const PDP_SKU_CLASS = "flex gap-2 text-xs text-muted-foreground";

export function ProductDetailSection({
  product,
  selectedOptionsPromise,
  stockRead,
  variantPromise,
}: {
  product: ProductDetails;
  selectedOptionsPromise: Promise<SelectedOptions>;
  stockRead: Promise<VariantStock>;
  variantPromise: Promise<ProductVariant | undefined>;
}) {
  const meta = (
    <>
      <ProductSchema
        product={{
          handle: product.handle,
          title: product.title,
          description: product.description,
          images: product.images,
          vendor: product.vendor,
          currencyCode: product.currencyCode,
          priceRange: product.priceRange,
          offerCount:
            product.variantsComplete && product.variants
              ? product.variants.length
              : product.variantsCount,
          availableForSale: product.availableForSale,
          sku: product.defaultVariantSku,
        }}
      />
      <ProductOpenGraph
        availableForSale={product.availableForSale}
        price={product.priceRange.minVariantPrice}
      />
      <BreadcrumbSchema
        items={[
          { name: HOME_BREADCRUMB_LABEL, path: "/" },
          { name: product.title, path: `/products/${product.handle}` },
        ]}
      />
    </>
  );
  return (
    <>
      {meta}
      <PdpSelectionProvider>
        <div className={PDP_TOP_CLASS}>
          <Breadcrumbs
            items={[
              { href: "/", label: HOME_BREADCRUMB_LABEL },
              { href: `/products/${product.handle}`, label: product.title },
            ]}
          />
          <div className={PDP_GRID_CLASS} data-slot="pdp-grid">
            <ProductMediaArea product={product} selectedOptionsPromise={selectedOptionsPromise} />
            <ProductInfoArea
              product={product}
              stockRead={stockRead}
              variantPromise={variantPromise}
            />
          </div>
        </div>
        {/* Liquid's blocks under the media and info: the description, complementary picks, then frequently bought together. */}
        <div className="min-w-0 empty:hidden" data-slot="pdp-below">
          <ProductDescriptionSection descriptionHtml={product.descriptionHtml} />
          {/* One boundary, so complementary picks never land above an already shown FBT and push it down. */}
          <Suspense fallback={null}>
            {shopConfig.pdp.complementaryProducts.isEnabled ? (
              <PairsWellWith handle={product.handle} productId={product.id} />
            ) : null}
            {shopConfig.pdp.fbt.isEnabled ? (
              <FrequentlyBoughtTogether product={product} variantPromise={variantPromise} />
            ) : null}
          </Suspense>
        </div>
      </PdpSelectionProvider>
    </>
  );
}

function ProductMediaArea({
  product,
  selectedOptionsPromise,
}: {
  product: ProductDetails;
  selectedOptionsPromise: Promise<SelectedOptions>;
}) {
  if (!hasColorImagePartitioning(product.options)) {
    return <ProductMedia className={PDP_MEDIA_CLASS} media={product.media} title={product.title} />;
  }

  return (
    <ProductMedia
      className={PDP_MEDIA_CLASS}
      media={getSharedMedia(product.media, product.options)}
      title={product.title}
      desktopSlot={
        // Color image is the LCP slot; a pulsing skeleton flashes harder than an empty image canvas.
        <Suspense fallback={<div className="aspect-4/5 w-full" data-slot="media-tile" />}>
          <ResolvedColorImageGrid
            product={product}
            selectedOptionsPromise={selectedOptionsPromise}
          />
        </Suspense>
      }
      mobileSlot={
        <Suspense fallback={<div className={CAROUSEL_SLIDE_CLASS} data-slot="media-tile" />}>
          <ResolvedColorImageCarousel
            product={product}
            selectedOptionsPromise={selectedOptionsPromise}
          />
        </Suspense>
      }
    />
  );
}

async function ResolvedColorImageGrid({
  product,
  selectedOptionsPromise,
}: {
  product: ProductDetails;
  selectedOptionsPromise: Promise<SelectedOptions>;
}) {
  const image = getSelectedColorImage(product, await selectedOptionsPromise);
  if (!image) return null;
  return <ColorImageGrid images={[image]} title={product.title} />;
}

async function ResolvedColorImageCarousel({
  product,
  selectedOptionsPromise,
}: {
  product: ProductDetails;
  selectedOptionsPromise: Promise<SelectedOptions>;
}) {
  const image = getSelectedColorImage(product, await selectedOptionsPromise);
  if (!image) return null;
  return <ColorImageCarouselItems images={[image]} title={product.title} />;
}

function ProductInfoArea({
  product,
  stockRead,
  variantPromise,
}: {
  product: ProductDetails;
  stockRead: Promise<VariantStock>;
  variantPromise: Promise<ProductVariant | undefined>;
}) {
  return (
    <div className={PDP_INFO_CLASS} data-slot="pdp-info">
      <div className={PDP_MAIN_CLASS}>
        <div className={PDP_HEADER_CLASS} data-slot="product-info-header">
          {product.vendor ? <p className={PDP_VENDOR_CLASS}>{product.vendor}</p> : null}
          <h1 className={PDP_TITLE_CLASS} data-slot="pdp-title">
            {product.title}
          </h1>
        </div>

        <Suspense fallback={<ProductInfoFallback product={product} />}>
          <ProductInfoBody
            product={product}
            stockRead={stockRead}
            variantPromise={variantPromise}
          />
        </Suspense>
      </div>
    </div>
  );
}

// Complementary products already shown as "Frequently bought together" are not repeated here.
async function PairsWellWith({ handle, productId }: { handle: string; productId: string }) {
  const fbt = shopConfig.pdp.fbt.isEnabled
    ? await getFbtCompanions({ handle, locale: await getRouteCommerceLocale() })
    : undefined;
  if (fbt?.source === "complementary") return null;
  return (
    <ComplementaryProducts
      excludeHandles={fbt?.products.map((product) => product.handle) ?? []}
      handle={handle}
      limit={4}
      productId={productId}
      title="Complete the room"
    />
  );
}

type VariantStock = Record<string, number> | null;

/** Variant stock for the low-stock line, null when the counter is off or the read fails. */
export async function loadVariantStock(
  handle: string,
  locale: CommerceLocale,
): Promise<VariantStock> {
  if (!shopConfig.pdp.stockCounter.isEnabled) return null;
  return getVariantStock({ handle, locale }).catch(() => null);
}

// An in-time stock read draws the same notice in this boundary's skeleton and resolved info; a late one streams in.
export async function ProductInfoBody({
  product,
  stockRead,
  variantPromise,
}: {
  product: ProductDetails;
  stockRead: Promise<VariantStock>;
  variantPromise: Promise<ProductVariant | undefined>;
}) {
  const outcome = await loadStockOutcome(stockRead);
  const knownLowStock = "stock" in outcome ? lowStockNotice(outcome.stock) : undefined;
  return (
    <Suspense fallback={<ProductInfoFallback lowStock={knownLowStock} product={product} />}>
      <ResolvedProductInfo
        lowStock={stockSlot(outcome)}
        product={product}
        variantPromise={variantPromise}
      />
    </Suspense>
  );
}

const SECONDARY_READ_DEADLINE_MS = 300;

type StockOutcome = { late: Promise<VariantStock> } | { stock: VariantStock };

function loadStockOutcome(read: Promise<VariantStock>): Promise<StockOutcome> {
  return withinDeadline<StockOutcome>(
    read.then((stock) => ({ stock })),
    SECONDARY_READ_DEADLINE_MS,
    { late: read },
  );
}

function lowStockNotice(quantities: VariantStock): ReactNode {
  const { threshold } = shopConfig.pdp.stockCounter;
  if (!quantities || !hasLowStockVariant(quantities, threshold)) return undefined;
  return <StockNotice quantities={quantities} threshold={threshold} />;
}

function stockSlot(outcome: StockOutcome): ReactNode {
  if ("stock" in outcome) return lowStockNotice(outcome.stock);
  return (
    <Suspense fallback={null}>
      <LateStockNotice read={outcome.late} />
    </Suspense>
  );
}

async function LateStockNotice({ read }: { read: Promise<VariantStock> }) {
  return lowStockNotice(await read);
}

async function ResolvedProductInfo({
  lowStock,
  product,
  variantPromise,
}: {
  lowStock: ReactNode;
  product: ProductDetails;
  variantPromise: Promise<ProductVariant | undefined>;
}) {
  return (
    <ProductInfoContent
      lowStock={lowStock}
      product={product}
      selectedVariant={await variantPromise}
    />
  );
}

// Everything the resolved info renders below the buy buttons, so swapping the fallback moves nothing.
function ProductInfoTail({ product }: { product: ProductDetails }) {
  return (
    <>
      <TrustBadges />
      <ProductShare
        links={productShareLinks({
          imageUrl: product.featuredImage?.url,
          title: product.title,
          url: productUrl(product.handle),
        })}
        url={productUrl(product.handle)}
      />
    </>
  );
}

function productUrl(handle: string): string {
  return new URL(`/products/${handle}`, shopConfig.site.url).toString();
}

// The store is seeded from the URL-resolved variant so server HTML and client state agree on first paint.
function ProductInfoContent({
  lowStock,
  product,
  selectedVariant,
}: {
  lowStock?: ReactNode;
  product: ProductDetails;
  selectedVariant: ProductVariant | undefined;
}) {
  const formProduct = toProductFormInput(product, selectedVariant);
  const fallbackVariant = formProduct.selectedOrFirstAvailableVariant ?? undefined;
  const hasOptions = product.options.some((option) => option.values.length > 1);

  return (
    <ProductForm product={formProduct}>
      <div className={PDP_BLOCKS_CLASS}>
        <div className={PDP_PRICE_BLOCK_CLASS} data-slot="product-info-price">
          {product.hasUniformPricing ? (
            <UniformPrice product={product} />
          ) : (
            <ProductFormPrice fallbackVariant={fallbackVariant} />
          )}
          <VariantTaxNote fallbackTaxable={fallbackVariant?.taxable} />
        </div>
        <VariantSku fallbackSku={fallbackVariant?.sku} />
        <ProductHighlights items={product.highlights} />
        <div className={PDP_OPTIONS_BUY_CLASS}>
          {hasOptions ? <ProductFormOptions handle={product.handle} productPage /> : null}
          <div data-slot="pdp-buy">
            <BuyButtons
              fallbackVariant={fallbackVariant}
              availableForSale={product.availableForSale}
              buyItNow={shopConfig.pdp.buyItNow.isEnabled}
              lowStock={lowStock}
              quantityPicker={shopConfig.pdp.quantityPicker.isEnabled}
            />
          </div>
        </div>
        <ProductInfoTail product={product} />
        <ProductDetailTabs tabs={product.details} />
      </div>
      <PdpSelectionPublisher />
    </ProductForm>
  );
}

// Every variant costs the same, so the fallback and the resolved info show the price before the variant is known.
function UniformPrice({ product }: { product: ProductDetails }) {
  return (
    <ProductPrice
      amount={product.priceRange.minVariantPrice.amount}
      currencyCode={product.priceRange.minVariantPrice.currencyCode}
      compareAtAmount={product.compareAtPriceRange?.minVariantPrice.amount}
    />
  );
}

function ProductInfoFallback({
  lowStock,
  product,
}: {
  lowStock?: ReactNode;
  product: ProductDetails;
}) {
  // One variant, or all in stock alike: the label is known before the selected variant is.
  const showLabel = product.allVariantsInStock || product.variantsCount === 1;
  const allInStock = product.defaultVariant?.availableForSale ?? product.availableForSale;
  const hasOptions = product.options.some((option) => option.values.length > 1);
  const formProduct = toProductFormInput(product, product.defaultVariant);
  const defaultVariant = formProduct.selectedOrFirstAvailableVariant ?? undefined;
  const options = hasOptions ? (
    <ProductInfoOptions hideImages options={toStaticOptionGroups(product)} productPage />
  ) : null;
  return (
    <div className={PDP_BLOCKS_CLASS}>
      <div className={PDP_PRICE_BLOCK_CLASS}>
        {product.hasUniformPricing ? <UniformPrice product={product} /> : <ProductPriceSpace />}
        <p className={PDP_TAX_NOTE_CLASS}>
          {taxNote({
            taxable: defaultVariant?.taxable,
            taxesIncluded: shopConfig.pdp.taxesIncluded,
          })}
        </p>
      </div>
      {defaultVariant?.sku ? (
        <p className={PDP_SKU_CLASS}>
          <span>SKU:</span>
          <span>{defaultVariant.sku}</span>
        </p>
      ) : null}
      <ProductHighlights items={product.highlights} />
      {/* The same blocks the resolved info shows from the options down, inert until the real form replaces them. */}
      <StaticProductForm product={formProduct}>
        <div className={PDP_OPTIONS_BUY_CLASS}>
          {options}
          <div data-slot="pdp-buy">
            <BuyButtonsFallback
              buyItNow={shopConfig.pdp.buyItNow.isEnabled}
              buyItNowHidden={!allInStock}
              label={showLabel ? (allInStock ? "Add to Cart" : "Sold out") : null}
              lowStock={lowStock}
              price={product.defaultVariant?.price}
              quantityPicker={shopConfig.pdp.quantityPicker.isEnabled}
              showPrice={product.hasUniformPricing}
            />
          </div>
        </div>
        <div className={PDP_BLOCKS_CLASS} inert>
          <ProductInfoTail product={product} />
          <ProductDetailTabs tabs={product.details} />
        </div>
      </StaticProductForm>
    </div>
  );
}

/** The product page before the product loads: the same grid, gallery and info rhythm the product renders. */
export function ProductDetailSkeleton() {
  return (
    <div className={PDP_TOP_CLASS}>
      {/* The real breadcrumb row, hidden, so its responsive padding and line height hold the grid in place. */}
      <div aria-hidden="true" className="invisible">
        <Breadcrumbs items={[{ href: "/", label: HOME_BREADCRUMB_LABEL }]} />
      </div>
      <div aria-busy="true" className={PDP_GRID_CLASS} data-route-skeleton data-slot="pdp-grid">
        <SkeletonGallery />
        <div className={PDP_INFO_CLASS} data-slot="pdp-info">
          <div className={PDP_MAIN_CLASS}>
            <div className={PDP_HEADER_CLASS}>
              <SkeletonLine barClassName="w-16" className={PDP_VENDOR_CLASS} />
              <SkeletonLine barClassName="w-3/4" className={PDP_TITLE_CLASS} />
            </div>
            <div className={PDP_BLOCKS_CLASS}>
              <div aria-hidden="true" className={PDP_PRICE_BLOCK_CLASS}>
                <div className="grid items-center">
                  <ProductPriceSpace className="col-start-1 row-start-1" />
                  <Skeleton className="col-start-1 row-start-1 h-5 w-24" />
                </div>
                <SkeletonLine barClassName="w-2/3" className={PDP_TAX_NOTE_CLASS} />
              </div>
              <SkeletonLine barClassName="w-28" className={PDP_SKU_CLASS} />
              {/* A size group: label line, then one row of size buttons. */}
              <div aria-hidden="true" className="grid gap-3">
                <SkeletonLine barClassName="w-28" className="text-sm font-medium" />
                <div className="flex flex-wrap gap-2">
                  {["w-24", "w-26"].map((width) => (
                    <Skeleton className={cn("h-[2.4375rem] rounded-lg", width)} key={width} />
                  ))}
                </div>
              </div>
              <div data-slot="pdp-buy">
                <BuyButtonsFallback
                  buyItNow={shopConfig.pdp.buyItNow.isEnabled}
                  label={null}
                  price={undefined}
                  quantityPicker={shopConfig.pdp.quantityPicker.isEnabled}
                />
              </div>
              <TrustBadges />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SkeletonGallery() {
  return (
    <div className={PDP_MEDIA_CLASS} data-slot="pdp-media">
      {/* Media blocks stay static; a pulsing skeleton in the LCP slot flashes harder than an empty image canvas. */}
      <div className="grid gap-3 min-[750px]:hidden">
        {/* The carousel's first slide and the peek of the next; most products have more than one image. */}
        <div className={cn("overflow-hidden", CAROUSEL_TRACK_CLASS)}>
          {[0, 1].map((index) => (
            <div
              className={cn(CAROUSEL_SLIDE_CLASS, "bg-accent")}
              data-slot="media-tile"
              key={index}
            />
          ))}
        </div>
        {/* The carousel's dot row: 24px targets. */}
        <div aria-hidden="true" className="h-6" />
      </div>
      <div className={cn("hidden grid-cols-2 gap-2 min-[750px]:grid", STACKED_GALLERY_CLASS)}>
        {[0, 1].map((index) => (
          <div
            className="aspect-4/5 w-full rounded-media bg-accent"
            data-slot="media-tile"
            key={index}
          />
        ))}
      </div>
    </div>
  );
}
