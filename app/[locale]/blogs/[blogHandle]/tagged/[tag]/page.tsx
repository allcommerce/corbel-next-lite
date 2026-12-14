import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BlogIndex, BlogIndexSkeleton } from "@/components/blog/blog-index";
import { filterBlogByTag, parsePageParam, tagLabel, toTagHandle } from "@/lib/blog";
import { getBlog, getBlogWithAllArticles } from "@/lib/blog/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";
import { getShopifySitemapPage } from "@/lib/seo/server";
import { PLACEHOLDER_HANDLE } from "@/lib/static-params";

export async function generateStaticParams() {
  try {
    const { items } = await getShopifySitemapPage("BLOG", 1);
    const firstBlog = items[0];
    const blog = firstBlog ? await getBlog({ handle: firstBlog.handle }) : undefined;
    const firstTag = blog?.articles.flatMap((article) => article.tags)[0];
    return [
      blog && firstTag
        ? { blogHandle: blog.handle, tag: toTagHandle(firstTag) }
        : { blogHandle: PLACEHOLDER_HANDLE, tag: PLACEHOLDER_HANDLE },
    ];
  } catch {
    return [{ blogHandle: PLACEHOLDER_HANDLE, tag: PLACEHOLDER_HANDLE }];
  }
}

async function getTaggedBlog(blogHandle: string, tag: string) {
  if (blogHandle === PLACEHOLDER_HANDLE || tag === PLACEHOLDER_HANDLE) return undefined;
  const blog = await getBlogWithAllArticles({ handle: blogHandle });
  const tagged = blog ? filterBlogByTag(blog, tag) : undefined;
  return blog && tagged ? { ...tagged, allArticles: blog.articles } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/blogs/[blogHandle]/tagged/[tag]">): Promise<Metadata> {
  const { blogHandle, tag } = await params;
  if (blogHandle === PLACEHOLDER_HANDLE || tag === PLACEHOLDER_HANDLE) return {};
  const tagged = await getTaggedBlog(blogHandle, tag);
  if (!tagged) notFound();
  const pathname = `/blogs/${tagged.blog.handle}/tagged/${toTagHandle(tagged.tag)}`;
  const title = `${tagged.blog.title} · ${tagLabel(tagged.tag)}`;
  return {
    alternates: buildAlternates({ pathname }),
    description: tagged.blog.seo.description,
    openGraph: buildOpenGraph({
      description: tagged.blog.seo.description,
      title,
      type: "website",
      url: pathname,
    }),
    title,
  };
}

export default function TaggedBlogPage({
  params,
  searchParams,
}: PageProps<"/[locale]/blogs/[blogHandle]/tagged/[tag]">) {
  return (
    <Suspense fallback={<BlogIndexSkeleton />}>
      <TaggedBlogContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TaggedBlogContent({
  params,
  searchParams,
}: Pick<PageProps<"/[locale]/blogs/[blogHandle]/tagged/[tag]">, "params" | "searchParams">) {
  const [{ blogHandle, tag }, { page }] = await Promise.all([params, searchParams]);
  const tagged = await getTaggedBlog(blogHandle, tag);
  if (!tagged) notFound();
  // The h1 stays the blog's title, as in Liquid; the active pill names the tag.
  return (
    <BlogIndex
      activeTag={toTagHandle(tagged.tag)}
      allArticles={tagged.allArticles}
      blog={tagged.blog}
      page={parsePageParam(page)}
    />
  );
}
