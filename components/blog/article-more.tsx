import { BlogCarousel } from "@/components/sections/blog-carousel";
import { BLOG_CARD } from "@/components/sections/section-styles";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { articleNeighbours, relatedArticles } from "@/lib/blog";
import { getBlogWithAllArticles } from "@/lib/blog/server";
import type { BlogArticle } from "@/lib/blog/types";

import { ArticleCard } from "./article-card";

const NAV_LINK =
  "grid content-start gap-2 rounded-media border border-border px-6 py-5 transition-colors hover:border-foreground hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";
const NAV_LABEL =
  "text-xs leading-[1.6] font-medium tracking-[0.08em] text-muted-foreground uppercase";
const NAV_TITLE = "line-clamp-2 font-heading text-xl leading-[1.25]";

/**
 * Liquid's related-articles section: related cards under a rule (one per swipe on phones), then the previous/next
 * cards. A listing failure leaves the article itself untouched.
 */
export async function ArticleMore({ article }: { article: BlogArticle }) {
  const blog = await getBlogWithAllArticles({ handle: article.blogHandle }).catch(() => undefined);
  const articles = blog?.articles ?? [];
  const neighbours = articleNeighbours(articles, article.handle);
  const related = relatedArticles(articles, article);
  const blogPath = `/blogs/${article.blogHandle}`;
  const hasNav = Boolean(neighbours.previous || neighbours.next);
  if (related.length === 0 && !hasNav) return null;
  return (
    <Container className="grid gap-12">
      {related.length > 0 && (
        <section
          aria-labelledby="related-articles"
          className="grid gap-[clamp(1.5rem,calc(1.5rem+(100vw-390px)*16/810),2.5rem)] border-t border-border pt-[clamp(1.75rem,calc(1.75rem+(100vw-390px)*20/810),3rem)]"
        >
          <h2
            className="text-center font-heading text-[clamp(1.5rem,2vw,2rem)] leading-[1.2] font-normal"
            id="related-articles"
          >
            Related articles
          </h2>
          <BlogCarousel count={related.length} label="Related articles">
            {related.map((item) => (
              <li className={BLOG_CARD} key={item.handle}>
                <ArticleCard article={item} headingLevel="h3" />
              </li>
            ))}
          </BlogCarousel>
        </section>
      )}
      {hasNav && (
        <nav
          aria-label="More articles"
          className="grid gap-4 border-t border-border pt-8 min-[750px]:grid-cols-2 min-[750px]:gap-6"
          data-slot="article-nav"
        >
          {neighbours.previous ? (
            <Link className={NAV_LINK} href={`${blogPath}/${neighbours.previous.handle}`}>
              <span className={NAV_LABEL}>
                <span aria-hidden>← </span>Previous
              </span>
              <span className={NAV_TITLE}>{neighbours.previous.title}</span>
            </Link>
          ) : (
            <span aria-hidden className="hidden min-[750px]:block" />
          )}
          {neighbours.next && (
            <Link
              className={`${NAV_LINK} justify-items-end text-end`}
              href={`${blogPath}/${neighbours.next.handle}`}
            >
              <span className={NAV_LABEL}>
                Next<span aria-hidden> →</span>
              </span>
              <span className={NAV_TITLE}>{neighbours.next.title}</span>
            </Link>
          )}
        </nav>
      )}
    </Container>
  );
}
