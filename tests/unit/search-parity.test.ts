import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { shopConfig } from "@/lib/config";
import {
  PREDICTIVE_SEARCH_LIMIT,
  PREDICTIVE_SEARCH_TYPES,
  searchResultsCountLabel,
  toPredictiveSearchResult,
} from "@/lib/search";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("search copy from the Liquid theme", () => {
  it("offers Liquid's popular searches", () => {
    expect(shopConfig.search.popularTerms).toEqual([
      "Sofas",
      "Lighting",
      "Ceramics",
      "Linens",
      "New arrivals",
      "Sale",
    ]);
  });

  it("titles results with the count and the term", () => {
    expect(searchResultsCountLabel(32)).toBe("32 results");
    expect(searchResultsCountLabel(1)).toBe("1 result");
    expect(searchResultsCountLabel(0)).toBe("No results");
    expect(searchResultsCountLabel(1200)).toBe("1,200 results");
  });
});

describe("predictive search groups", () => {
  it("asks for every type Liquid shows, five of each", () => {
    expect([...PREDICTIVE_SEARCH_TYPES].sort()).toEqual([
      "ARTICLE",
      "COLLECTION",
      "PAGE",
      "PRODUCT",
      "QUERY",
    ]);
    expect(PREDICTIVE_SEARCH_LIMIT).toBe(5);
  });

  it("links collections, pages and articles and marks price ranges", () => {
    const result = toPredictiveSearchResult({
      articles: [
        {
          blog: { handle: "journal" },
          handle: "slow-living",
          id: "a1",
          publishedAt: "2026-03-02T10:00:00Z",
          title: "Slow living",
        },
      ],
      collections: [{ handle: "seating", id: "c1", title: "Seating" }],
      pages: [{ handle: "about", id: "p1", title: "About" }],
      products: [
        {
          featuredImage: null,
          handle: "velvet-sofa",
          id: "v1",
          priceRange: {
            maxVariantPrice: { amount: "2800.0", currencyCode: "USD" },
            minVariantPrice: { amount: "2450.0", currencyCode: "USD" },
          },
          title: "Velvet Sofa",
        },
        {
          featuredImage: null,
          handle: "vase",
          id: "v2",
          priceRange: {
            maxVariantPrice: { amount: "180.00", currencyCode: "USD" },
            minVariantPrice: { amount: "180.0", currencyCode: "USD" },
          },
          title: "Vase",
        },
      ],
      queries: [{ styledText: "<b>sof</b>a", text: "sofa" }],
    });
    expect(result.collections).toEqual([
      { href: "/collections/seating", id: "c1", title: "Seating" },
    ]);
    expect(result.pages).toEqual([{ href: "/pages/about", id: "p1", title: "About" }]);
    expect(result.articles).toEqual([
      {
        href: "/blogs/journal/slow-living",
        id: "a1",
        publishedAt: "2026-03-02T10:00:00Z",
        title: "Slow living",
      },
    ]);
    expect(result.products.map((product) => product.priceVaries)).toEqual([true, false]);
    expect(result.queries).toEqual([{ styledText: "<b>sof</b>a", text: "sofa" }]);
  });
});

describe("search page markup", () => {
  const controls = source("components/search/search-controls.tsx");

  it("joins the input and the submit button in one field", () => {
    const form = controls.slice(controls.indexOf("<form"), controls.indexOf("</form>"));
    expect(form).toContain("overflow-hidden");
    expect(form).toContain("border border-input");
    expect(form).not.toContain("gap-2.5");
    expect(form).toContain("bg-foreground");
  });

  it("keeps tab labels in sentence case", () => {
    const tabs = controls.slice(controls.indexOf("export function SearchTabs"));
    expect(tabs).not.toContain("uppercase");
  });

  it("sets the title as Liquid's page header: 24px to its cap line, then the scaled header gap to the form", () => {
    const page = source("app/[locale]/search/page.tsx");
    expect(page).toContain('<Sections className="gap-5 min-[750px]:gap-6 min-[990px]:gap-8">');
    expect(page).toContain('<header className="grid gap-6">');
    expect(page).toContain("[text-box:trim-start_cap_alphabetic]");
  });

  it("ends at the search section's 80px bottom padding, scaled to 60px on tablets and 40px on phones", () => {
    expect(source("app/[locale]/search/page.tsx")).toContain(
      '<Page className="pt-0 pb-10 min-[750px]:pb-15 min-[990px]:pb-20">',
    );
  });

  // Liquid component-search.css .section-search__product-grid: columns 12px apart on phones, 20px from 750px.
  it("sets the product columns 12px apart on phones, where collection grids use 16px", () => {
    // Whitespace-insensitive: the formatter wraps the call once it outgrows a line.
    const page = source("app/[locale]/search/page.tsx")
      .replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/,? \)/g, ")");
    expect(page).toContain(
      'cn("grid grid-cols-2 min-[750px]:grid-cols-3 min-[990px]:grid-cols-4", BROWSE_GRID_GAP, "gap-x-3 min-[750px]:gap-x-5")',
    );
    // The collection density toggle styles [data-browse-grid]; Liquid's search grid ignores a shopper's choice.
    const all = source("app/[locale]/search/page.tsx");
    expect(
      all.slice(all.indexOf('data-wide-grid="search"'), all.indexOf("{all.products.map")),
    ).not.toContain("data-browse-grid");
  });

  it("titles the page with the result count and a breadcrumb", () => {
    const page = source("app/[locale]/search/page.tsx");
    expect(page).toContain("searchResultsCountLabel(");
    expect(page).toContain("<Breadcrumbs");
  });
});

describe("predictive search panel", () => {
  const modal = source("components/nav/search-modal.tsx");

  it("is Liquid's 940px panel, full screen on phones", () => {
    expect(modal).toContain("md:max-w-235");
    expect(modal).toMatch(/max-md:h-dvh|max-md:min-h-dvh/);
  });

  it("shows popular searches when empty and every result group", () => {
    for (const label of ["Popular searches", "Collections", "Pages", "Articles", "Products"]) {
      expect(modal).toContain(label);
    }
    expect(modal).toContain("PREDICTIVE_SEARCH_TYPES");
  });
});

describe("predictive search review fixes", () => {
  const modal = source("components/nav/search-modal.tsx");
  const groups = modal.slice(modal.indexOf("function ProductGroup"));

  it("renders product and link suggestions as real links that close only on a same-tab click", () => {
    expect(groups).toContain("<Link");
    expect(groups).toMatch(/href=\{item\.href\}/);
    expect(groups).toMatch(/href=\{`\/products\/\$\{product\.handle\}`\}/);
    expect(groups).toContain("onClick={onFollow}");
    expect(groups).not.toContain("onNavigate(");
    expect(modal).toMatch(/isSameTabLinkClick\(event/);
  });

  it("derives the predictive item types from the GraphQL fragments, not handwritten shapes", () => {
    const index = source("lib/search/index.ts");
    expect(index).not.toMatch(/blog: \{ handle: string \}|priceRange: \{ maxVariantPrice/);
    expect(index).toContain("ShopifyPredictiveSearchItems");
    const types = source("lib/shopify/transforms/search/types.ts");
    expect(types).toContain("ResultOf<typeof PREDICTIVE_SEARCH_PRODUCT_FRAGMENT>");
    expect(types).toContain("ResultOf<typeof PREDICTIVE_SEARCH_ARTICLE_FRAGMENT>");
    expect(source("lib/search/client.ts")).not.toMatch(/interface PredictiveSearchRouteData/);
  });

  it("spaces content groups with the parent's grid gap, not child margins", () => {
    const list = source("components/search/search-content-list.tsx");
    expect(list).not.toMatch(/\bmb-\d/);
    expect(list).toContain("gap-12");
  });
});
