import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";

import { ArticleCard } from "@/components/blog/article-card";
import { PageHeader } from "@/components/content/page-header";
import { NewsletterBand } from "@/components/newsletter/newsletter-band";
import { Container } from "@/components/ui/container";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { Skeleton } from "@/components/ui/skeleton";
import { blogTags, paginateBlog } from "@/lib/blog";
import type { Blog, BlogArticle } from "@/lib/blog/types";
import { shopConfig } from "@/lib/config";
import { paginationParts } from "@/lib/pagination";
import { truncateWords } from "@/lib/search";
import { isAdminApiConfigured } from "@/lib/shopify/admin/server";

const ARTICLES_PER_PAGE = 6;

export interface BlogIndexProps {
  /** The handle of the tag the list is narrowed to; the featured card stays off a tagged list. */
  activeTag?: string;
  blog: Blog;
  /** Every article of the blog, for the tag pills; defaults to `blog.articles`. */
  allArticles?: BlogArticle[];
  page: number;
}

export function BlogIndex({ activeTag, allArticles, blog, page }: BlogIndexProps) {
  const blogPath = `/blogs/${blog.handle}`;
  const basePath = activeTag ? `${blogPath}/tagged/${activeTag}` : blogPath;
  const tags = blogTags(allArticles ?? blog.articles);
  const current = paginateBlog(blog.articles, {
    featured: !activeTag,
    page,
    perPage: ARTICLES_PER_PAGE,
  });

  return (
    <>
      <div className="pb-8 min-[750px]:pb-12 min-[990px]:pb-16">
        <Container>
          <PageHeader
            intro={blog.seo.description || undefined}
            path={blogPath}
            title={blog.title}
          />
          {current.featured ? <FeaturedArticle article={current.featured} /> : null}
          {shopConfig.blog.tagFilter.isEnabled && tags.length > 0 && (
            <nav
              aria-label="Filter by tag"
              className="mb-10 flex flex-wrap gap-2 border-b border-border pb-6"
            >
              <TagPill current={!activeTag} href={blogPath} label="All" />
              {tags.map((tag) => (
                <TagPill
                  current={tag.handle === activeTag}
                  href={`${blogPath}/tagged/${tag.handle}`}
                  key={tag.handle}
                  label={tag.label}
                />
              ))}
            </nav>
          )}
          {current.articles.length > 0 ? (
            <div className="mb-12 grid gap-8 min-[750px]:grid-cols-2 min-[990px]:grid-cols-3">
              {current.articles.map((article) => (
                <ArticleCard article={article} key={article.handle} />
              ))}
            </div>
          ) : current.featured ? null : (
            <div className="grid justify-items-center gap-5 py-16 text-center">
              <p className="font-heading text-2xl">
                {page > 1 ? "This page has no articles." : "No articles found."}
              </p>
              {page > 1 || activeTag ? (
                <Link
                  className="inline-flex h-12 items-center rounded-md border border-foreground px-8 text-sm font-medium button-type transition-colors hover:bg-foreground hover:text-background"
                  href={blogPath}
                >
                  {page > 1 ? "Back to the first page" : "Show all articles"}
                </Link>
              ) : null}
            </div>
          )}
          {current.pages > 1 && page <= current.pages ? (
            <BlogPagination basePath={basePath} page={page} pages={current.pages} />
          ) : null}
        </Container>
      </div>
      <JournalNewsletter />
    </>
  );
}

function TagPill({ current, href, label }: { current: boolean; href: string; label: string }) {
  const className =
    "inline-flex min-h-11 items-center rounded-full border px-5 py-2 text-xs font-medium tracking-[0.04em] transition-colors";
  return current ? (
    <span
      aria-current="page"
      className={`${className} border-foreground bg-foreground text-background`}
    >
      {label}
    </span>
  ) : (
    <Link
      className={`${className} border-border text-muted-foreground hover:border-foreground hover:text-foreground`}
      href={href}
    >
      {label}
    </Link>
  );
}

const FEATURED_EXCERPT_WORDS = 36;

function FeaturedArticle({ article }: { article: BlogArticle }) {
  const href = `/blogs/${article.blogHandle}/${article.handle}`;
  const publishedAt = new Intl.DateTimeFormat(shopConfig.localization.locale, {
    dateStyle: "long",
  }).format(new Date(article.publishedAt));
  return (
    <Link
      className="group mb-16 grid overflow-hidden rounded-md border border-border bg-card text-card-foreground transition-shadow duration-300 hover:shadow-[0_16px_48px_rgb(0_0_0/0.08)] min-[750px]:grid-cols-[1.5fr_1fr]"
      href={href}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-muted">
        {article.image ? (
          <Image
            alt={article.image.altText}
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
            fetchPriority="high"
            fill
            loading="eager"
            preload
            sizes="100vw"
            src={article.image.url}
          />
        ) : (
          <ImagePlaceholder className="size-full bg-muted" />
        )}
      </div>
      <div className="flex flex-col justify-center p-6 min-[750px]:p-8 min-[1025px]:px-10 min-[1025px]:py-12">
        <span className="mb-4 text-xs font-medium tracking-widest text-brand uppercase">
          Featured
        </span>
        <p className="mb-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <time dateTime={article.publishedAt}>{publishedAt}</time>
          {[article.author, `${article.readingMinutes} min read`].filter(Boolean).map((item) => (
            <span className="inline-flex items-center gap-3" key={item}>
              <span aria-hidden className="size-[3px] rounded-full bg-muted-foreground/50" />
              {item}
            </span>
          ))}
        </p>
        <h2 className="mb-[clamp(0.625rem,calc(0.625rem+(100vw-390px)*6/810),1rem)] font-heading text-2xl leading-[1.2] text-balance min-[750px]:text-[clamp(1.5rem,2.5vw,2.5rem)]">
          {article.title}
        </h2>
        {article.excerpt && (
          <p className="mb-6 text-sm leading-[1.7] text-pretty text-muted-foreground">
            {truncateWords(article.excerpt, FEATURED_EXCERPT_WORDS)}
          </p>
        )}
        <span
          aria-hidden
          className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium tracking-[0.04em] uppercase"
        >
          <span className="underline decoration-foreground/40 underline-offset-4 transition-colors group-hover:decoration-foreground">
            Read more
          </span>
          <ArrowRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </span>
      </div>
    </Link>
  );
}

function pageHref(basePath: string, page: number): string {
  return page === 1 ? basePath : `${basePath}?page=${page}`;
}

function BlogPagination({
  basePath,
  page,
  pages,
}: {
  basePath: string;
  page: number;
  pages: number;
}) {
  const arrow =
    "inline-flex size-11 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-8">
      {page > 1 ? (
        <Link aria-label="Previous page" className={arrow} href={pageHref(basePath, page - 1)}>
          <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      ) : (
        <span aria-hidden className={`${arrow} text-muted-foreground/50 hover:bg-transparent`}>
          <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
        </span>
      )}
      <ol className="flex items-center gap-1">
        {paginationParts(page, pages).map((number, index) => (
          <li key={number ?? `gap-${index}`}>
            {number === null ? (
              <span
                aria-hidden
                className="inline-flex size-11 items-center justify-center text-sm text-muted-foreground"
              >
                …
              </span>
            ) : number === page ? (
              <span
                aria-current="page"
                className="inline-flex size-11 items-center justify-center rounded-md bg-foreground text-sm text-background"
              >
                {number}
              </span>
            ) : (
              <Link
                aria-label={`Page ${number}`}
                className="inline-flex size-11 items-center justify-center rounded-md text-sm transition-colors hover:bg-muted"
                href={pageHref(basePath, number)}
              >
                {number}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link aria-label="Next page" className={arrow} href={pageHref(basePath, page + 1)}>
          <ChevronRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      ) : (
        <span aria-hidden className={`${arrow} text-muted-foreground/50 hover:bg-transparent`}>
          <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
        </span>
      )}
    </nav>
  );
}

/** Liquid's blog template closes with a centred newsletter on the muted scheme. */
function JournalNewsletter() {
  // Without an Admin API token there is nowhere to send the email, as the newsletter section.
  if (!isAdminApiConfigured()) return null;
  return (
    <section
      aria-labelledby="journal-newsletter"
      className="section-padding bg-background text-foreground"
      data-scheme="scheme-2"
      style={{ "--section-pb": "96px", "--section-pt": "96px" } as CSSProperties}
    >
      <NewsletterBand
        buttonLabel="Subscribe"
        disclaimer="We respect your privacy. Unsubscribe at any time."
        heading="Subscribe to the Journal"
        id="journal-newsletter"
        text="New articles, material stories, and the occasional studio visit — delivered once a month."
      />
    </section>
  );
}

export function BlogIndexSkeleton() {
  return (
    <div aria-busy="true" className="pb-8 min-[750px]:pb-12 min-[990px]:pb-16" data-route-skeleton>
      <Container>
        <div className="grid gap-4 pt-4 pb-5 min-[750px]:gap-5 min-[750px]:pt-5 min-[750px]:pb-6 min-[990px]:gap-6 min-[990px]:pt-6 min-[990px]:pb-8">
          <Skeleton className="h-4 w-32" />
          <div className="grid gap-3">
            <Skeleton className="h-10 w-1/3 min-[750px]:h-14" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        </div>
        <div className="mb-16 grid overflow-hidden rounded-md border border-border min-[750px]:grid-cols-[1.5fr_1fr]">
          <Skeleton className="aspect-4/3 w-full rounded-none" />
          <div className="grid content-center gap-4 p-6 min-[750px]:p-8 min-[1025px]:px-10 min-[1025px]:py-12">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      </Container>
    </div>
  );
}
