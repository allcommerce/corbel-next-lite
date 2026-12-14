import type { Blog } from "@/lib/blog/types";

/** Shopify's tag handle, as Liquid builds `/blogs/<blog>/tagged/<tag>` URLs: "Material stories" -> "material-stories". */
export function toTagHandle(tag: string): string {
  return tag
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** A tag as shoppers read it: a handle-style tag ("studio-visits") becomes words ("Studio visits"). */
export function tagLabel(tag: string): string {
  if (!/^[\p{Ll}\p{N}]+(?:[-_][\p{Ll}\p{N}]+)*$/u.test(tag)) return tag;
  const words = tag.replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Every tag the articles carry, once per handle, sorted by label: the blog's filter pills. */
export function blogTags(articles: { tags: string[] }[]): { handle: string; label: string }[] {
  const tags = new Map<string, string>();
  for (const article of articles) {
    for (const tag of article.tags) {
      const handle = toTagHandle(tag);
      if (handle && !tags.has(handle)) tags.set(handle, tagLabel(tag));
    }
  }
  return [...tags]
    .map(([handle, label]) => ({ handle, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** The `?page=` number: a positive whole number, else 1. */
export function parsePageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : 1;
}

/**
 * One page of a newest-first article list. With `featured`, page 1 leads with the newest article and every page
 * holds one extra, as the Liquid blog paginates, so the grid under the featured card still has `perPage` cards.
 */
export function paginateBlog<T>(
  articles: T[],
  { featured, page, perPage }: { featured: boolean; page: number; perPage: number },
): { articles: T[]; featured: T | null; pages: number } {
  const size = perPage + (featured ? 1 : 0);
  const pages = Math.max(1, Math.ceil(articles.length / size));
  const slice = articles.slice((page - 1) * size, page * size);
  if (featured && page === 1 && slice.length > 0) {
    return { articles: slice.slice(1), featured: slice[0] ?? null, pages };
  }
  return { articles: slice, featured: null, pages };
}

/** The blog narrowed to articles carrying the tag, with the tag's own spelling; undefined when none match. */
export function filterBlogByTag(
  blog: Blog,
  tagHandle: string,
): { blog: Blog; tag: string } | undefined {
  const wanted = toTagHandle(tagHandle);
  const articles = blog.articles.filter((article) =>
    article.tags.some((tag) => toTagHandle(tag) === wanted),
  );
  const tag = articles[0]?.tags.find((candidate) => toTagHandle(candidate) === wanted);
  return tag ? { blog: { ...blog, articles }, tag } : undefined;
}

const WORDS_PER_MINUTE = 250;

/** Reading time in whole minutes (at least one) for an article body in HTML or plain text, as Liquid's `divided_by`. */
export function readingMinutes(html: string): number {
  const words = html
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.floor(words / WORDS_PER_MINUTE));
}

/** The articles either side of `handle` in a newest-first list: `previous` is older, `next` is newer. */
export function articleNeighbours<T extends { handle: string }>(
  articles: T[],
  handle: string,
): { next: T | null; previous: T | null } {
  const index = articles.findIndex((article) => article.handle === handle);
  if (index === -1) return { next: null, previous: null };
  return { next: articles[index - 1] ?? null, previous: articles[index + 1] ?? null };
}

/** Up to `count` other articles, those sharing more tags first, then newest (the list's own order). */
export function relatedArticles<T extends { handle: string; tags: string[] }>(
  articles: T[],
  current: { handle: string; tags: string[] },
  count = 3,
): T[] {
  const tags = new Set(current.tags.map(toTagHandle));
  return articles
    .filter((article) => article.handle !== current.handle)
    .map((article, order) => ({
      article,
      order,
      shared: article.tags.filter((tag) => tags.has(toTagHandle(tag))).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.order - b.order)
    .slice(0, count)
    .map(({ article }) => article);
}

export interface ShareLink {
  href: string;
  label: string;
  network: "email" | "facebook" | "pinterest" | "x";
}

/** Share intents for an article in the Liquid theme's order (copy link sits before email). */
export function articleShareLinks({
  imageUrl,
  title,
  url,
}: {
  imageUrl?: string;
  title: string;
  url: string;
}): ShareLink[] {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    { href: `https://x.com/intent/post?url=${u}&text=${t}`, label: "Share on X", network: "x" },
    {
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      label: "Share on Facebook",
      network: "facebook",
    },
    {
      href: `https://pinterest.com/pin/create/button/?url=${u}&description=${t}${imageUrl ? `&media=${encodeURIComponent(imageUrl)}` : ""}`,
      label: "Pin on Pinterest",
      network: "pinterest",
    },
    { href: `mailto:?subject=${t}&body=${u}`, label: "Share by email", network: "email" },
  ];
}

/** Up to two initials for the author avatar, as Liquid's article meta draws them. */
export function authorInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
