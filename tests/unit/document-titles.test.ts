import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

// theme.liquid's <title>: {{ page_title }} &ndash; {{ shop.name }}, the shop name alone on the home page.
describe("document titles", () => {
  it("joins the page title and the shop name with an en dash", () => {
    expect(read("app/[locale]/layout.tsx")).toContain("template: `%s – ${shopConfig.site.name}`");
  });

  it("titles the home page with the shop name alone", () => {
    expect(read("app/[locale]/page.tsx")).toContain("title: { absolute: shopConfig.site.name }");
  });

  it("uses Liquid's cart and search page titles", () => {
    expect(read("app/[locale]/cart/page.tsx")).toContain('title: "Your Shopping Cart"');
    const search = read("app/[locale]/search/page.tsx");
    expect(search).toContain(
      '`Search: ${total} ${total === 1 ? "result" : "results"} found for "${query}"`',
    );
  });
});

// Codex on #121: the title's count must not repeat the page's Shopify requests.
describe("search title count", () => {
  it("reads the All tab once per request, shared by the page and its metadata", () => {
    const server = read("lib/search/server.ts");
    expect(server).toContain("const searchAllPageOnce = cache(");
    expect(server).toContain(
      "return searchAllPageOnce(locale.country, locale.language, page, query);",
    );
    const page = read("app/[locale]/search/page.tsx");
    expect(page.match(/readSearchAllPage\(/g)).toHaveLength(2);
    expect(page).not.toContain("fetchSearchAllPage(");
  });
});
