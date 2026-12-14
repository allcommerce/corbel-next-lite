import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ArticleCard } from "@/components/blog/article-card";
import { ArticlePage } from "@/components/blog/article-page";
import { BlogIndex } from "@/components/blog/blog-index";
import { NewsletterBand } from "@/components/newsletter/newsletter-band";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import type { BlogArticle } from "@/lib/blog/types";

vi.mock("@/components/sections/render-sections", () => ({ RenderSections: () => null }));

const ARTICLE: BlogArticle = {
  author: "Corbel Studio",
  blogHandle: "journal",
  blogTitle: "Journal",
  body: "<ol><li>Dust</li></ol>",
  excerpt: "Three simple rituals.",
  handle: "caring-for-solid-wood",
  image: null,
  publishedAt: "2026-03-01T10:00:00Z",
  readingMinutes: 3,
  seo: { description: "", title: "" },
  tags: [],
  title: "Caring for Solid Wood",
};

/** The opening tag of the first element whose text is `text`. */
const tagOf = (html: string, text: string) => {
  const end = html.indexOf(`>${text}<`);
  return html.slice(html.lastIndexOf("<", end), end + 1);
};

describe("newsletter band (Liquid newsletter section, centred)", () => {
  const html = renderToStaticMarkup(
    createElement(NewsletterBand, {
      buttonLabel: "Subscribe",
      disclaimer: "We respect your privacy. Unsubscribe at any time.",
      heading: "Subscribe to the Journal",
      id: "journal-newsletter",
      text: "New articles, delivered once a month.",
    }),
  );

  it("sets the heading at the section-heading size, 32px on phones to 40px", () => {
    expect(tagOf(html, "Subscribe to the Journal")).toContain("text-[clamp(2rem,3vw,2.5rem)]");
  });

  it("keeps heading, intro and form in Liquid's 640px column", () => {
    expect(html).toContain("max-w-160");
    expect(tagOf(html, "New articles, delivered once a month.")).toContain("leading-[1.65]");
  });

  it("stacks the field over the button on phones, as Liquid does under 641px", () => {
    expect(html).toContain("max-[640px]:flex-col");
  });

  it("colours intro and disclaimer with the scheme's --scheme-text-muted, as Liquid's newsletter text", () => {
    for (const text of [
      "New articles, delivered once a month.",
      "We respect your privacy. Unsubscribe at any time.",
    ]) {
      expect(tagOf(html, text)).toContain("text-muted-strong");
      expect(tagOf(html, text)).not.toContain("text-muted-foreground");
    }
  });
});

describe("newsletter form", () => {
  it("asks for 'Your email address', Liquid's newsletter placeholder", () => {
    const html = renderToStaticMarkup(createElement(NewsletterForm, {}));
    expect(html).toContain('placeholder="Your email address"');
    expect(html).toMatch(/<label[^>]*>Your email address<\/label>/);
  });
});

describe("journal article card (Liquid snippets/article-card.liquid)", () => {
  const html = renderToStaticMarkup(
    createElement(ArticleCard, { article: { ...ARTICLE, tags: ["wood", "care"] } }),
  );

  it("sizes tag pills as Liquid's: 4px by 12px padding at the 1.6 leading, caps tracking, 29px tall", () => {
    const pill = tagOf(html, "Wood");
    expect(pill).toContain("px-3 py-1");
    expect(pill).toContain("leading-[1.6]");
    expect(pill).toContain("tracking-[0.15em]");
    expect(pill).not.toContain("min-h-8");
  });

  it("keeps tags, meta, title and excerpt 12px apart, and the link 16px under the excerpt", () => {
    expect(html).toMatch(/<div class="grid gap-4"><div class="grid gap-3"><ul aria-label="Tags"/);
  });

  it("separates meta items with Liquid's 3px dot 12px either side, not a typed middle dot", () => {
    expect(html).not.toContain(">·<");
    expect(html).toContain("size-[3px] rounded-full bg-current opacity-50");
    expect(html).toMatch(/<p class="flex flex-wrap items-center gap-3 /);
  });

  it("sets the excerpt at Liquid's 1.65 leading and Read more at the button tracking", () => {
    expect(tagOf(html, "Three simple rituals.")).toContain("leading-[1.65]");
    expect(html).toMatch(/tracking-\[0\.06em\] uppercase"[^>]*><span[^>]*>Read more/);
  });
});

describe("journal featured card", () => {
  const html = renderToStaticMarkup(
    createElement(BlogIndex, {
      blog: {
        articles: [ARTICLE],
        handle: "journal",
        seo: { description: "", title: "" },
        title: "Journal",
      },
      page: 1,
    }),
  );

  it("titles the card at 24px on phones and 2.5vw from 750px", () => {
    const title = tagOf(html, "Caring for Solid Wood");
    expect(title).toContain("text-2xl");
    expect(title).toContain("leading-[1.2]");
    expect(title).toContain("min-[750px]:text-[clamp(1.5rem,2.5vw,2.5rem)]");
  });

  it("draws Read more as Liquid's 14px text button with a 44px target", () => {
    const cta = html.slice(html.indexOf("Read more") - 400, html.indexOf("Read more"));
    expect(cta).toContain("min-h-11");
    expect(cta).toContain("text-sm");
    expect(cta).toContain("tracking-[0.04em]");
  });
});

describe("article body", () => {
  it("numbers ordered lists in the ink colour, as Liquid leaves list markers unstyled", () => {
    const html = renderToStaticMarkup(createElement(ArticlePage, { article: ARTICLE }));
    expect(html).toContain("[&amp;_ol&gt;li]:marker:text-foreground");
  });
});
