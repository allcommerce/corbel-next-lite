import { Suspense } from "react";

import { ArticleCard } from "@/components/blog/article-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getBlog } from "@/lib/blog/server";
import type { BlogPostsSection } from "@/lib/sections/types";

import { BlogCarousel } from "./blog-carousel";
import { SectionFrame } from "./section-frame";
import { BLOG_CARD, BLOG_CONTROLS, BLOG_GRID } from "./section-styles";

async function Articles({ section }: { section: BlogPostsSection }) {
  const blog = await getBlog({ handle: section.blogHandle, limit: section.articlesCount });
  const articles = blog?.articles.slice(0, section.articlesCount) ?? [];
  if (articles.length === 0) return null;
  return (
    <BlogCarousel
      count={articles.length}
      label={section.heading || blog?.title}
      slots={section.articlesCount}
    >
      {articles.map((article) => (
        <li className={BLOG_CARD} key={article.handle}>
          <ArticleCard article={article} headingLevel="h3" />
        </li>
      ))}
    </BlogCarousel>
  );
}

export function BlogPosts({ section }: { section: BlogPostsSection }) {
  return (
    <SectionFrame action={section.viewAll} frame={section}>
      <Suspense
        fallback={
          <div className="grid gap-4 min-[750px]:gap-0">
            <div className={BLOG_GRID}>
              {Array.from({ length: section.articlesCount }, (_, index) => (
                <Skeleton key={index} className={`aspect-3/2 ${BLOG_CARD}`} />
              ))}
            </div>
            {section.articlesCount > 1 && (
              <div aria-hidden className={BLOG_CONTROLS}>
                <Skeleton className="size-11 rounded-full" />
                <Skeleton className="size-11 rounded-full" />
              </div>
            )}
          </div>
        }
      >
        <Articles section={section} />
      </Suspense>
    </SectionFrame>
  );
}
