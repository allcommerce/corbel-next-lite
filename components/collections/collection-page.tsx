import Image from "next/image";
import { type ReactNode, Suspense } from "react";

import { CollectionViewedTracker } from "@/components/analytics/trackers";
import {
  BrowseBodyResults,
  BrowseBodyToolbar,
  BrowseResultsFallback,
} from "@/components/collections/browse";
import { CollectionBrowseProvider } from "@/components/collections/collection-browse-provider";
import { BrowseToolbarFallback } from "@/components/collections/toolbar";
import { BreadcrumbSchema } from "@/components/schema/breadcrumb-schema";
import { CollectionSchema } from "@/components/schema/collection-schema";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Page } from "@/components/ui/page";
import { Sections } from "@/components/ui/sections";
import { Skeleton } from "@/components/ui/skeleton";
import type { BrowseResults, BrowseState, Collection, SortValue } from "@/lib/collections/types";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";
import type { Image as ImageType } from "@/lib/media/types";

interface CollectionDetailPageProps {
  collection: Collection;
  /** The order with no `sort_by`, when it is not the store's own (Featured). */
  defaultSort?: SortValue;
  filteredSortExclude?: SortValue[];
  handle: string;
  /** The sort menu's name for the collection's own order, from `collectionDefaultSort`. */
  manualSortLabel?: string;
  resultsPromise: Promise<BrowseResults>;
  sortExclude?: SortValue[];
  statePromise: Promise<BrowseState>;
}

export function CollectionDetailPage({
  collection,
  defaultSort,
  filteredSortExclude,
  handle,
  manualSortLabel,
  resultsPromise,
  sortExclude,
  statePromise,
}: CollectionDetailPageProps) {
  const breadcrumbs = collectionBreadcrumbs(handle, collection.title);
  return (
    <>
      {collection.id ? (
        <CollectionViewedTracker collection={{ handle: collection.handle, id: collection.id }} />
      ) : null}
      <Page className="pt-0 pb-10 min-[750px]:pb-20">
        {collection.image ? (
          <CollectionHero
            breadcrumbs={breadcrumbs}
            collection={collection}
            handle={handle}
            image={collection.image}
          />
        ) : null}
        <Container className={collection.image ? "mt-4" : undefined}>
          <Sections className="gap-0">
            {collection.image ? null : (
              <CollectionHeader breadcrumbs={breadcrumbs} collection={collection} handle={handle} />
            )}
            <Suspense fallback={<CollectionBrowseFallback />}>
              <CollectionBrowseProvider
                handle={handle}
                path={`/collections/${handle}`}
                state={statePromise}
              >
                <div className="min-w-0">
                  <BrowseBodyToolbar
                    defaultSort={defaultSort}
                    filteredSortExclude={filteredSortExclude}
                    manualSortLabel={manualSortLabel}
                    results={resultsPromise}
                    showShortCount
                    sortExclude={sortExclude}
                  />
                  <BrowseArea>
                    <ProductsHeading />
                    <BrowseBodyResults results={resultsPromise} />
                  </BrowseArea>
                </div>
              </CollectionBrowseProvider>
            </Suspense>
          </Sections>
        </Container>
      </Page>
    </>
  );
}

// Shaped like the image hero, which Corbel collections carry by default, so the grid does not jump when it resolves.
export function CollectionDetailSkeleton() {
  return (
    <Page aria-busy="true" className="pt-0 pb-10 min-[750px]:pb-20" data-route-skeleton>
      <Container className={BREADCRUMB_ROW_CLASS_NAME}>
        <Skeleton className="h-4 w-40" />
      </Container>
      <div className="min-h-70 bg-accent min-[750px]:min-h-100" />
      <Container className="mt-4">
        <Sections className="gap-0">
          <CollectionBrowseFallback />
        </Sections>
      </Container>
    </Page>
  );
}

// Liquid's default collection template: 4 columns from 750px, no rails.
function BrowseArea({ children }: { children: ReactNode }) {
  return (
    <div className="grid content-start gap-5 pt-3 min-[750px]:pt-8" data-wide-grid="collection">
      {children}
    </div>
  );
}

function CollectionBrowseFallback() {
  return (
    <div className="min-w-0">
      <BrowseToolbarFallback resultCount={null} shortCount={null} />
      <BrowseArea>
        <ProductsHeading />
        <BrowseResultsFallback />
      </BrowseArea>
    </div>
  );
}

// Product card titles are h3, so the grid needs an h2 for a gapless outline.
function ProductsHeading() {
  return <h2 className="sr-only">Products</h2>;
}

function collectionBreadcrumbs(handle: string, title: string) {
  return [
    { name: HOME_BREADCRUMB_LABEL, path: "/" },
    { name: "Collections", path: "/collections" },
    { name: title, path: `/collections/${handle}` },
  ];
}

// Liquid's breadcrumb row above the hero: the page header's top space, the hero 20px below.
const BREADCRUMB_ROW_CLASS_NAME = "mb-6";

/** Liquid's collection hero: the collection image behind the title, bottom-start, on a corner scrim. */
function CollectionHero({
  breadcrumbs: breadcrumbItems,
  collection,
  handle,
  image,
}: {
  breadcrumbs: ReturnType<typeof collectionBreadcrumbs>;
  collection: Collection;
  handle: string;
  image: ImageType;
}) {
  const { description, title, updatedAt } = collection;
  return (
    <>
      <BreadcrumbSchema items={breadcrumbItems} />
      <CollectionSchema collection={{ handle, title, description, updatedAt }} />
      <Container className={BREADCRUMB_ROW_CLASS_NAME}>
        <Breadcrumbs
          items={breadcrumbItems.map((item) => ({ href: item.path, label: item.name }))}
        />
      </Container>
      <header className="relative flex min-h-70 items-end overflow-hidden bg-[#2a2a2a] min-[750px]:min-h-100">
        <Image
          alt={image.altText}
          className="object-cover"
          fetchPriority="high"
          fill
          loading="eager"
          preload
          sizes="100vw"
          src={image.url}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-tr from-black/65 via-black/25 to-transparent"
        />
        <Container className="relative grid w-full gap-4 py-8 text-white min-[750px]:py-10">
          <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] text-balance">
            <Link href={`/collections/${handle}`}>{title}</Link>
          </h1>
          {description && (
            <p className="max-w-[500px] text-sm leading-[1.6] text-pretty">{description}</p>
          )}
        </Container>
      </header>
    </>
  );
}

/** Liquid's plain collection header, the shared page header: breadcrumb, h1 and the description. */
function CollectionHeader({
  breadcrumbs: breadcrumbItems,
  collection,
  handle,
}: {
  breadcrumbs: ReturnType<typeof collectionBreadcrumbs>;
  collection: Collection;
  handle: string;
}) {
  const { title, description, updatedAt } = collection;
  return (
    <>
      <BreadcrumbSchema items={breadcrumbItems} />
      <CollectionSchema collection={{ handle, title, description, updatedAt }} />
      <header className="grid gap-6 pb-5 min-[750px]:pb-6 min-[990px]:pb-8">
        <Breadcrumbs
          items={breadcrumbItems.map((item) => ({ href: item.path, label: item.name }))}
        />
        <div className="grid gap-3">
          {/* The title's box starts on its cap line, so the gap above it is the ink gap under the breadcrumb. */}
          <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] [text-box:trim-start_cap_alphabetic] not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]">
            <Link href={`/collections/${handle}`}>{title}</Link>
          </h1>
          {description && (
            <p className="max-w-[72ch] text-pretty text-muted-foreground">{description}</p>
          )}
        </div>
      </header>
    </>
  );
}
