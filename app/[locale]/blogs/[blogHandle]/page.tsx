import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BlogIndex, BlogIndexSkeleton } from "@/components/blog/blog-index";
import { parsePageParam } from "@/lib/blog";
import { getBlog, getBlogWithAllArticles } from "@/lib/blog/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { getShopifySitemapPage } from "@/lib/seo/server";
import { PLACEHOLDER_HANDLE, PRERENDER_LIMIT } from "@/lib/static-params";

export async function generateStaticParams() {
  try {
    const { items } = await getShopifySitemapPage("BLOG", 1);
    return items.length
      ? items.slice(0, PRERENDER_LIMIT).map((item) => ({ blogHandle: item.handle }))
      : [{ blogHandle: PLACEHOLDER_HANDLE }];
  } catch {
    return [{ blogHandle: PLACEHOLDER_HANDLE }];
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/blogs/[blogHandle]">): Promise<Metadata> {
  const { blogHandle } = await params;
  if (blogHandle === PLACEHOLDER_HANDLE) return {};
  const blog = await getBlog({
    handle: blogHandle,
  });
  if (!blog) notFound();
  const pathname = `/blogs/${blog.handle}`;
  return {
    alternates: buildAlternates({ pathname }),
    description: blog.seo.description,
    openGraph: buildOpenGraph({
      description: blog.seo.description,
      title: blog.seo.title,
      type: "website",
      url: pathname,
    }),
    title: blog.seo.title,
  };
}

export default function BlogPage({
  params,
  searchParams,
}: PageProps<"/[locale]/blogs/[blogHandle]">) {
  return (
    <Suspense fallback={<BlogIndexSkeleton />}>
      <BlogPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BlogPageContent({
  params,
  searchParams,
}: Pick<PageProps<"/[locale]/blogs/[blogHandle]">, "params" | "searchParams">) {
  const { blogHandle } = await params;
  if (blogHandle === PLACEHOLDER_HANDLE) notFound();
  // Every article, so the tag pills and later pages cover the whole blog; one cached entry per blog.
  const [blog, { page }] = await Promise.all([
    getBlogWithAllArticles({ handle: blogHandle }),
    searchParams,
  ]);
  if (!blog) notFound();
  return <BlogIndex blog={blog} page={parsePageParam(page)} />;
}
