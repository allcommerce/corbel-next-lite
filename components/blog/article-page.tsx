import Image from "next/image";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/content/page-header";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Prose } from "@/components/ui/prose";
import { Skeleton } from "@/components/ui/skeleton";
import {
  articleShareLinks,
  authorInitials,
  readingMinutes,
  tagLabel,
  toTagHandle,
} from "@/lib/blog";
import type { BlogArticle } from "@/lib/blog/types";
import { shopConfig } from "@/lib/config";

import { ArticleShare } from "./article-share";

export interface ArticlePageProps {
  article: BlogArticle;
  /** Previous/next and related articles, streamed after the article itself. */
  more?: ReactNode;
}

/** Liquid's main-article default when the author has no bio of their own. */
const DEFAULT_AUTHOR_BIO = "Writes for the studio journal.";

// Liquid's --content-block-gap (24→40px) between blocks and --content-section-gap (28→48px) after the
// body and the author card, both ramping linearly from 390 to 1200px.
const BLOCK_GAP = "gap-[clamp(1.5rem,calc(1.5rem+(100vw-390px)*16/810),2.5rem)]";
const SECTION_GAP = "gap-[clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)]";
const HERO =
  "aspect-16/9 max-h-[80svh] w-full overflow-hidden rounded-media bg-muted min-[750px]:aspect-21/9";

export function ArticlePageSkeleton() {
  return (
    <div aria-busy="true" className="pb-12 min-[750px]:pb-18 min-[990px]:pb-24" data-route-skeleton>
      <Container>
        <div className="grid gap-4 pb-5 min-[750px]:gap-5 min-[750px]:pb-6 min-[990px]:gap-6 min-[990px]:pb-8">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-9 w-3/4 min-[750px]:h-14" />
        </div>
        <div className={`grid ${BLOCK_GAP}`}>
          <Skeleton className={HERO} />
          <div className="grid gap-2.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      </Container>
    </div>
  );
}

export function ArticlePage({ article, more }: ArticlePageProps) {
  const publishedAt = new Intl.DateTimeFormat(shopConfig.localization.locale, {
    dateStyle: "long",
  }).format(new Date(article.publishedAt));
  const blogPath = `/blogs/${article.blogHandle}`;
  const url = new URL(`${blogPath}/${article.handle}`, shopConfig.site.url).toString();
  const minutes = readingMinutes(article.body ?? "");
  const author = article.author?.trim() ?? "";
  const initials = author ? authorInitials(author) : "";
  // Liquid's gap to Related: the author card's --content-section-gap plus the section's 64px bottom
  // padding × --section-padding-scale.
  return (
    <div className="grid gap-[calc(clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)+2rem)] pb-12 min-[750px]:gap-[calc(clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)+3rem)] min-[750px]:pb-18 min-[990px]:gap-[calc(clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)+4rem)] min-[990px]:pb-24">
      <Container>
        <PageHeader
          parents={[{ href: blogPath, label: article.blogTitle }]}
          path={`${blogPath}/${article.handle}`}
          title={article.title}
        />
        <div className={`grid ${SECTION_GAP}`}>
          <div className={`grid ${BLOCK_GAP}`}>
            {article.image && (
              <div className={`relative ${HERO}`} data-slot="article-hero">
                <Image
                  alt={article.image.altText}
                  className="object-cover"
                  fetchPriority="high"
                  fill
                  loading="eager"
                  preload
                  sizes="100vw"
                  src={article.image.url}
                />
              </div>
            )}
            <div
              className="flex flex-wrap items-center gap-5 border-b border-border pb-[clamp(0.875rem,calc(0.875rem+(100vw-390px)*10/810),1.5rem)]"
              data-slot="article-meta"
            >
              {initials && (
                <span
                  aria-hidden
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold tracking-[0.04em] text-brand-foreground"
                >
                  {initials}
                </span>
              )}
              <div className="grid gap-0.5">
                {author && <span className="text-sm font-medium">{author}</span>}
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <time dateTime={article.publishedAt}>{publishedAt}</time>
                  <span aria-hidden className="size-[3px] rounded-full bg-current opacity-50" />
                  <span>{minutes} min read</span>
                </div>
              </div>
              {article.tags.length > 0 && (
                <ul
                  aria-label="Tags"
                  className="flex w-full flex-wrap gap-2 min-[750px]:ms-auto min-[750px]:w-auto"
                >
                  {article.tags.map((tag) => (
                    <li className="flex" key={tag}>
                      <Link
                        className="inline-flex rounded-full bg-muted px-4 py-1 text-xs leading-[1.6] font-medium text-muted-foreground transition-colors hover:bg-border hover:text-foreground"
                        href={`${blogPath}/tagged/${toTagHandle(tag)}`}
                      >
                        {tagLabel(tag)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Prose className="w-full max-w-none prose-p:leading-[1.8] prose-li:leading-[1.8] prose-figcaption:mt-3 prose-figcaption:text-xs prose-figcaption:leading-[1.8] [&_ol>li]:marker:text-foreground">
              <div
                // oxlint-disable-next-line react/no-danger -- Article bodies pass through sanitizeShopifyHtml when fetched.
                dangerouslySetInnerHTML={{ __html: article.body ?? "" }}
              />
            </Prose>
          </div>
          <div className={`grid ${BLOCK_GAP}`}>
            <ArticleShare
              links={articleShareLinks({ imageUrl: article.image?.url, title: article.title, url })}
              url={url}
            />
            {author && (
              <aside
                aria-label="About the author"
                className="flex flex-col items-center gap-6 rounded-media border border-border bg-card p-6 text-center text-card-foreground min-[750px]:flex-row min-[750px]:p-8 min-[750px]:text-start"
                data-slot="author-bio"
              >
                <span
                  aria-hidden
                  className="flex size-18 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold tracking-[0.04em] text-brand-foreground"
                >
                  {initials}
                </span>
                <div className="grid gap-2">
                  <p className="font-heading text-xl leading-[1.6] font-medium!">{author}</p>
                  <p className="text-sm leading-[1.7] text-pretty text-muted-foreground">
                    {article.authorBio || DEFAULT_AUTHOR_BIO}
                  </p>
                </div>
              </aside>
            )}
          </div>
        </div>
      </Container>
      {more}
    </div>
  );
}
