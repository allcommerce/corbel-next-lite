import { cn } from "cn";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductViewedTracker } from "@/components/analytics/trackers";
import {
  loadVariantStock,
  ProductDetailSection,
  ProductDetailSkeleton,
} from "@/components/product-detail/product-detail-section";
import { RECENTLY_VIEWED_SECTION_CLASS } from "@/components/product-detail/product-section-classes";
import { ProductStory, ProductStorySkeleton } from "@/components/product-detail/product-story";
import {
  RecentlyViewedRecorder,
  RecentlyViewedSection,
} from "@/components/product-detail/recently-viewed";
import { RelatedProductsSection } from "@/components/product/related-products-section";
import { Container } from "@/components/ui/container";
import { Page } from "@/components/ui/page";
import { Sections } from "@/components/ui/sections";
import { shopConfig } from "@/lib/config";
import { getRouteCommerceLocale } from "@/lib/params/server";
import {
  buildProductUrl,
  defaultSelectedOptions,
  findListedVariant,
  findLoadedVariant,
  getSelectedColor,
  hasColorImagePartitioning,
  parseSelectedOptions,
  toSelectedOptionList,
} from "@/lib/product";
import { getProduct, getSearchIndexProducts } from "@/lib/product/server";
import { type SelectedOptions } from "@/lib/product/types";
import type { ProductVariant } from "@/lib/product/types";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { fetchProductVariant } from "@/lib/shopify/operations/products/server";
import { PLACEHOLDER_HANDLE } from "@/lib/static-params";

async function buildProductMetadata(
  handle: string,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<Metadata> {
  const product = await getProduct({ handle, locale: await getRouteCommerceLocale() });
  if (!product) notFound();
  const canonicalPath = `/products/${handle}`;
  const color = getSelectedColor(product, parseSelectedOptions(product.options, searchParams));
  const image = color?.image ?? product.featuredImage;
  const images = image
    ? [
        {
          alt: image.altText,
          url: image.url,
          ...(image.width > 0 && image.height > 0
            ? { height: image.height, width: image.width }
            : {}),
        },
      ]
    : ["/og-default.png"];
  return {
    alternates: buildAlternates({
      pathname: canonicalPath,
    }),
    description: product.seo.description,
    openGraph: buildOpenGraph({
      description: product.seo.description,
      images,
      title: product.seo.title,
      url: color ? buildProductUrl(handle, [color.option]) : canonicalPath,
    }),
    title: product.seo.title,
    twitter: {
      card: "summary_large_image",
      description: product.seo.description,
      images,
      title: product.seo.title,
    },
  };
}

export async function generateStaticParams() {
  try {
    const { products } = await getSearchIndexProducts({
      limit: 1,
      locale: await getRouteCommerceLocale(),
    });
    const first = products[0];
    return [{ handle: first ? first.handle : PLACEHOLDER_HANDLE }];
  } catch {
    return [{ handle: PLACEHOLDER_HANDLE }];
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  if (handle === PLACEHOLDER_HANDLE) return {};
  return buildProductMetadata(handle, (await searchParams) ?? {});
}

export default function ProductPage({
  params,
  searchParams,
}: PageProps<"/[locale]/products/[handle]">) {
  const { storyHandle } = shopConfig.pdp;
  // The story band runs into the footer as Liquid's does.
  return (
    <Page className="grid gap-10 pt-0 pb-0">
      <Container className="bg-background">
        <Sections>
          <Suspense fallback={<ProductDetailSkeleton />}>
            <ProductPageContent params={params} searchParams={searchParams} />
          </Suspense>
        </Sections>
      </Container>
      {/* Outside the container so the tinted band spans the viewport, as in Liquid. */}
      {storyHandle ? (
        <Suspense fallback={<ProductStorySkeleton />}>
          <ProductStory handle={storyHandle} />
        </Suspense>
      ) : null}
      {shopConfig.pdp.recentlyViewed.isEnabled ? (
        <Container className={cn("bg-background empty:hidden", RECENTLY_VIEWED_SECTION_CLASS)}>
          <Suspense fallback={null}>
            <ProductRecentlyViewed params={params} />
          </Suspense>
        </Container>
      ) : null}
    </Page>
  );
}

async function ProductRecentlyViewed({
  params,
}: Pick<PageProps<"/[locale]/products/[handle]">, "params">) {
  const [{ handle }, locale] = await Promise.all([params, getRouteCommerceLocale()]);
  if (handle === PLACEHOLDER_HANDLE) return null;
  const product = await getProduct({ handle, locale });
  if (product?.isGiftCard) return null;
  return <RecentlyViewedSection country={locale.country} currentHandle={handle} />;
}

async function ProductPageContent({
  params,
  searchParams,
}: Pick<PageProps<"/[locale]/products/[handle]">, "params" | "searchParams">) {
  const [{ handle }, locale] = await Promise.all([params, getRouteCommerceLocale()]);
  if (handle === PLACEHOLDER_HANDLE) notFound();
  // Started beside the product, which never waits on it; the info boundary awaits it within a deadline.
  const stockRead = loadVariantStock(handle, locale);
  const product = await getProduct({ handle, locale });
  if (!product) notFound();

  // Keep selection separate from the variant query so the static shell stays coherent and the picker never waits on Shopify.
  const selectedOptionsPromise: Promise<SelectedOptions> = searchParams.then(
    (resolvedSearchParams) => ({
      ...defaultSelectedOptions(product),
      ...parseSelectedOptions(product.options, resolvedSearchParams ?? {}),
    }),
  );
  const variantPromise: Promise<ProductVariant | undefined> = searchParams.then(
    async (resolvedSearchParams) => {
      const urlOptions = parseSelectedOptions(product.options, resolvedSearchParams ?? {});
      if (Object.keys(urlOptions).length === 0) return product.defaultVariant;
      const selectedOptions = { ...defaultSelectedOptions(product), ...urlOptions };
      // A complete variant list answers any combination the product has, as fresh as the cached product.
      const listedVariant = findListedVariant(product, selectedOptions);
      if (listedVariant) return listedVariant;
      // With no variant for sale and one gallery for every variant, the cached product answers the selection; a restock shows once that cache refreshes.
      if (!product.availableForSale && !hasColorImagePartitioning(product.options)) {
        const loadedVariant = findLoadedVariant(product, selectedOptions);
        if (loadedVariant) return loadedVariant;
      }
      // Uncached: past 250 variants the list is partial, and Shopify picks the variant for a combination the product lacks.
      return fetchProductVariant({
        handle,
        locale,
        selectedOptions: toSelectedOptionList(selectedOptions),
      });
    },
  );
  return (
    <>
      <Suspense fallback={null}>
        <ProductViewedTracker
          product={{
            handle: product.handle,
            id: product.id,
            title: product.title,
            vendor: product.vendor,
          }}
          variantPromise={variantPromise}
        />
      </Suspense>
      {product.isGiftCard ? null : (
        <RecentlyViewedRecorder
          product={{
            country: locale.country,
            featuredImage: product.featuredImage,
            handle: product.handle,
            id: product.id,
            price: product.price,
            title: product.title,
            vendor: product.vendor,
          }}
        />
      )}
      <ProductDetailSection
        product={product}
        selectedOptionsPromise={selectedOptionsPromise}
        stockRead={stockRead}
        variantPromise={variantPromise}
      />
      {shopConfig.pdp.relatedProducts.isEnabled && !product.isGiftCard ? (
        <RelatedProductsSection handle={handle} limit={4} productId={product.id} />
      ) : null}
    </>
  );
}
