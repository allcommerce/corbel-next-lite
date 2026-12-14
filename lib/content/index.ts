import { shopConfig } from "@/lib/config";

/** First breadcrumb item, shared by the visible trail and its BreadcrumbList data. */
export const HOME_BREADCRUMB_LABEL = "Home";

export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${new Intl.NumberFormat(shopConfig.localization.locale).format(count)} ${count === 1 ? singular : plural}`;
}

/** The browse toolbar's count: the products on screen out of the whole result. */
export function formatShowingCount(shown: number, total: number): string {
  return `Showing ${new Intl.NumberFormat(shopConfig.localization.locale).format(shown)} of ${formatCount(total, "product")}`;
}

export function summarizeText(text: string, maxLength = 200): string {
  const summary = text.replace(/\s+/g, " ").trim();
  return summary.length > maxLength ? `${summary.slice(0, maxLength - 1).trimEnd()}…` : summary;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

/** Plain text from Shopify HTML: a space per tag keeps blocks apart, and common entities decode. */
export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (!entity.startsWith("#")) return ENTITIES[entity.toLowerCase()] ?? match;
      const hex = entity[1] === "x" || entity[1] === "X";
      const codePoint = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      // Out-of-range references (past U+10FFFF) stay as written rather than throwing.
      return codePoint >= 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    });
}

/** A run of section copy: plain, bold (`**text**`), or a link (`[label](href)`). */
export type CopySegment =
  | { kind: "link"; href: string; text: string }
  | { kind: "strong"; text: string }
  | { kind: "text"; text: string };

// Store paths, absolute http(s) URLs and mailto: addresses; anything else stays as plain text.
function copyHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\/\S+$/i.test(href) || /^mailto:[^\s@]+@[^\s@]+$/i.test(href)) return href;
  return null;
}

const COPY_MARKUP = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Section copy as paragraphs (one per line) of plain, bold and linked runs: the subset of Liquid's
 * rich text settings the storefront's metaobjects carry, written `**bold**` and `[label](/path)`.
 * Markup does not nest: whichever run opens first wins and its inner text stays literal, so
 * `[a **b** c](/x)` is one link labelled `a **b** c`.
 */
export function parseCopy(copy: string): CopySegment[][] {
  return copy
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const segments: CopySegment[] = [];
      let cursor = 0;
      for (const match of line.matchAll(COPY_MARKUP)) {
        const [whole, strong, label, rawHref] = match;
        const href = label ? copyHref(rawHref ?? "") : null;
        if (label && !href) continue;
        if (match.index > cursor) {
          segments.push({ kind: "text", text: line.slice(cursor, match.index) });
        }
        segments.push(
          href && label
            ? { href, kind: "link", text: label }
            : { kind: "strong", text: strong ?? "" },
        );
        cursor = match.index + whole.length;
      }
      if (cursor < line.length) segments.push({ kind: "text", text: line.slice(cursor) });
      return segments;
    });
}
