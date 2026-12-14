import type { Metadata } from "next";
import { Suspense } from "react";

import { CollectionCard } from "@/components/collections/collection-card";
import { CollectionsPagination } from "@/components/collections/collections-pagination";
import { PageHeader } from "@/components/content/page-header";
import { Container } from "@/components/ui/container";
import { Page } from "@/components/ui/page";
import { parsePageParam } from "@/lib/blog";
import {
  hiddenCollectionHandles,
  listedCollections,
  paginateCollectionList,
} from "@/lib/collections";
import { getCollectionsListing } from "@/lib/collections/server";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const title = "Collections";
  const description = "Browse products by collection.";
  return {
    title,
    description,
    alternates: buildAlternates({
      pathname: "/collections",
    }),
    openGraph: buildOpenGraph({
      title,
      description,
      url: "/collections",
      type: "website",
    }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-default.png"],
    },
  };
}

export default function CollectionsPage({ searchParams }: PageProps<"/[locale]/collections">) {
  return (
    <Page className="pt-0 pb-8 min-[750px]:pb-12 min-[990px]:pb-16">
      <Container>
        <PageHeader
          breadcrumb="Collections"
          intro="Browse our curated collections."
          path="/collections"
          title="All collections"
        />
        {/* Page 1 is cached, so as the fallback it keeps the default view in the static shell without a shift. */}
        <Suspense fallback={<CollectionsListPage page={1} />}>
          <RequestedCollectionsListPage searchParams={searchParams} />
        </Suspense>
      </Container>
    </Page>
  );
}

async function RequestedCollectionsListPage({
  searchParams,
}: Pick<PageProps<"/[locale]/collections">, "searchParams">) {
  const { page } = await searchParams;
  return <CollectionsListPage page={parsePageParam(page)} />;
}

async function CollectionsListPage({ page }: { page: number }) {
  const listed = listedCollections(
    await getCollectionsListing({ locale: await getRouteCommerceLocale() }),
    hiddenCollectionHandles(),
  );
  const { collections, pages } = paginateCollectionList(listed, page);
  if (collections.length === 0) {
    return <p className="text-muted-foreground">No collections found.</p>;
  }
  return (
    <div className="grid gap-12">
      <div className="grid grid-cols-2 gap-4 min-[750px]:grid-cols-3 min-[750px]:gap-6">
        {collections.map((collection, index) => (
          <CollectionCard
            key={collection.handle}
            collection={collection}
            loading={page === 1 && index < 3 ? "eager" : "lazy"}
          />
        ))}
      </div>
      <CollectionsPagination basePath="/collections" page={page} pages={pages} />
    </div>
  );
}
