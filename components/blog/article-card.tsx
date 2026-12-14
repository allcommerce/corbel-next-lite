import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { tagLabel, toTagHandle } from "@/lib/blog";
import type { BlogArticle } from "@/lib/blog/types";
import { shopConfig } from "@/lib/config";

export interface ArticleCardProps {
  article: BlogArticle;
  /** h3 when the cards sit under their own h2, such as Related articles. */
  headingLevel?: "h2" | "h3";
}

export function ArticleCard({ article, headingLevel: Heading = "h2" }: ArticleCardProps) {
  const blogPath = `/blogs/${article.blogHandle}`;
  const href = `${blogPath}/${article.handle}`;
  const publishedAt = new Intl.DateTimeFormat(shopConfig.localization.locale, {
    dateStyle: "long",
  }).format(new Date(article.publishedAt));
  return (
    <article className="group grid content-start gap-5">
      <Link
        aria-hidden
        className="relative aspect-3/2 overflow-hidden rounded-md bg-muted"
        href={href}
        tabIndex={-1}
      >
        {article.image ? (
          <Image
            alt=""
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
            fill
            sizes="100vw"
            src={article.image.url}
          />
        ) : (
          <ImagePlaceholder className="size-full bg-muted" />
        )}
      </Link>
      <div className="grid gap-4">
        <div className="grid gap-3">
          {article.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {article.tags.slice(0, 3).map((tag) => (
                <li key={tag}>
                  <Link
                    className="inline-block rounded-full border border-border px-3 py-1 text-xs leading-[1.6] tracking-[0.15em] text-muted-foreground uppercase transition-colors hover:border-foreground hover:text-foreground"
                    href={`${blogPath}/tagged/${toTagHandle(tag)}`}
                  >
                    {tagLabel(tag)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <time dateTime={article.publishedAt}>{publishedAt}</time>
            {[`${article.readingMinutes} min read`, article.author].filter(Boolean).map((item) => (
              <span className="inline-flex items-center gap-3 whitespace-nowrap" key={item}>
                <span aria-hidden className="size-[3px] rounded-full bg-current opacity-50" />
                {item}
              </span>
            ))}
          </p>
          <Heading className="font-heading text-2xl leading-[1.25] font-normal text-balance">
            <Link className="hover:underline hover:underline-offset-4" href={href}>
              {article.title}
            </Link>
          </Heading>
          {article.excerpt && (
            <p className="line-clamp-2 text-sm leading-[1.65] text-pretty text-muted-foreground">
              {article.excerpt}
            </p>
          )}
        </div>
        <Link
          aria-hidden
          className="inline-flex items-center gap-2 justify-self-start text-xs font-medium tracking-[0.06em] uppercase"
          href={href}
          tabIndex={-1}
        >
          <span className="underline decoration-foreground/40 underline-offset-4">Read more</span>
          <ArrowRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      </div>
    </article>
  );
}
