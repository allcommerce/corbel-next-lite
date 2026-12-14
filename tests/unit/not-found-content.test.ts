import { createElement, isValidElement, type ReactElement, Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import MissingPage from "@/app/[locale]/[...missing]/page";
import { NOT_FOUND_DESTINATIONS, NotFoundContent } from "@/components/not-found/not-found-content";
import { isStorefrontRoute } from "@/lib/i18n/request";

const html = () => renderToStaticMarkup(createElement(NotFoundContent));

describe("NotFoundContent", () => {
  it("keeps the page header's 24px between breadcrumb and title at every width, as Liquid", () => {
    expect(html()).toContain('<section class="mx-auto w-full max-w-page px-gutter grid gap-6"');
  });

  it("draws the Liquid 404: breadcrumb, title and intro", () => {
    const markup = html();
    expect(markup).toMatch(
      /<nav aria-label="Breadcrumb"[^>]*>[\s\S]*href="\/"[\s\S]*Home[\s\S]*Page not found/,
    );
    expect(markup).toMatch(/<h1[^>]*>Page not found<\/h1>/);
    expect(markup).toContain(
      "The page you&#x27;re looking for doesn&#x27;t exist or has been moved. Try searching for what you need or pick a popular destination below.",
    );
  });

  it("searches products with a plain GET form that works before hydration", () => {
    const markup = html();
    const form = markup.match(/<form[^>]*>/)?.[0] ?? "";
    for (const attribute of ['action="/search"', 'method="get"', 'role="search"'])
      expect(form).toContain(attribute);
    expect(markup).toMatch(/<label[^>]*for="not-found-search"[^>]*>Search the store<\/label>/);
    const input = markup.match(/<input[^>]*id="not-found-search"[^>]*>/)?.[0] ?? "";
    for (const attribute of ['name="q"', 'type="search"']) expect(input).toContain(attribute);
    expect(markup).toContain('placeholder="Search products…"');
    expect(markup).toContain('<input type="hidden" name="type" value="product"/>');
    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*>Search<\/button>/);
  });

  it("lists the demo's popular destinations, each a page the storefront serves", () => {
    expect(NOT_FOUND_DESTINATIONS).toEqual([
      { href: "/collections/all", label: "Shop all" },
      { href: "/pages/about", label: "About" },
      { href: "/pages/contact", label: "Contact" },
      { href: "/blogs/journal", label: "Journal" },
    ]);
    for (const { href } of NOT_FOUND_DESTINATIONS)
      expect([href, isStorefrontRoute(href)]).toEqual([href, true]);
    const markup = html();
    expect(markup).toMatch(/<nav aria-label="Popular destinations"/);
    for (const { href, label } of NOT_FOUND_DESTINATIONS)
      expect(markup).toMatch(new RegExp(`href="${href}"[^>]*>${label}</a>`));
    expect(markup).toMatch(/href="\/"[^>]*>Back to home page<\/a>/);
  });
});

describe("missing route", () => {
  it("renders the not-found content in its own HTML rather than throwing to a client-rendered boundary", () => {
    const markup = renderToStaticMarkup(MissingPage());
    expect(markup).toMatch(/<h1[^>]*>Page not found<\/h1>/);
  });

  it("still throws notFound() behind Suspense, so the build stores no complete 200 shell", async () => {
    const children = (MissingPage() as ReactElement<{ children: ReactElement[] }>).props.children;
    const boundary = children.find(
      (child) => isValidElement(child) && child.type === Suspense,
    ) as ReactElement<{ children: ReactElement }>;
    const thrower = boundary.props.children.type as () => Promise<never>;
    await expect(thrower()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});

// Liquid .not-found-search input: 12px padding around a 1.6 line and a 1px border, 48.4px, which sets the row.
describe("404 search field height, as Liquid", () => {
  it("sizes the field by padding and leading, not a fixed 48px", () => {
    const html = renderToStaticMarkup(createElement(NotFoundContent));
    const field = html.match(/<input[^>]*id="not-found-search"[^>]*>/)?.[0] ?? "";
    expect(field).toContain("py-3");
    expect(field).toContain("leading-[1.6]");
    expect(field).not.toContain("h-12");
  });
});
