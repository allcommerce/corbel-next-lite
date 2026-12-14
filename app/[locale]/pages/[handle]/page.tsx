import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RichTextPage, RichTextPageSkeleton } from "@/components/content/rich-text-page";
import { getPage } from "@/lib/pages/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { getShopifySitemapPage } from "@/lib/seo/server";
import { PLACEHOLDER_HANDLE, PRERENDER_LIMIT } from "@/lib/static-params";

export async function generateStaticParams() {
  try {
    const { items } = await getShopifySitemapPage("PAGE", 1);
    return items.length
      ? items.slice(0, PRERENDER_LIMIT).map((item) => ({ handle: item.handle }))
      : [{ handle: PLACEHOLDER_HANDLE }];
  } catch {
    return [{ handle: PLACEHOLDER_HANDLE }];
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pages/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  if (handle === PLACEHOLDER_HANDLE) return {};
  const page = await getPage({
    handle,
  });
  if (!page) notFound();
  const pathname = `/pages/${page.handle}`;
  return {
    alternates: buildAlternates({ pathname }),
    description: page.seo.description,
    openGraph: buildOpenGraph({
      description: page.seo.description,
      title: page.seo.title,
      type: "website",
      url: pathname,
    }),
    title: page.seo.title,
  };
}

export default function ShopifyPage({ params }: PageProps<"/[locale]/pages/[handle]">) {
  return (
    <Suspense fallback={<RichTextPageSkeleton />}>
      <ShopifyPageContent params={params} />
    </Suspense>
  );
}

async function ShopifyPageContent({
  params,
}: Pick<PageProps<"/[locale]/pages/[handle]">, "params">) {
  const { handle } = await params;
  if (handle === PLACEHOLDER_HANDLE) notFound();
  const page = await getPage({ handle });
  if (!page) notFound();
  return <RichTextPage body={page.body} path={`/pages/${page.handle}`} title={page.title} />;
}
