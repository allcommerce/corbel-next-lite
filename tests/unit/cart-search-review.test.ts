import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { orderDiscounts } from "@/lib/cart";
import { searchResultsCountLabel } from "@/lib/search";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const functionBody = (code: string, name: string) => {
  const start = code.indexOf(`function ${name}`);
  const rest = code.slice(start + 1);
  const end = rest.search(/\n(?:export )?(?:async )?function /);
  return code.slice(start, end === -1 ? undefined : start + 1 + end);
};

type Allocation = NonNullable<
  Parameters<typeof orderDiscounts>[0][number]["orderDiscountAllocations"]
>[number];

const money = (amount: string) => ({ amount, currencyCode: "USD" as const });
const allocation = (
  amount: string,
  extra: {
    code?: string;
    targetSelection?: Allocation["sourceDiscountApplication"]["targetSelection"];
    title?: string;
  },
): Allocation => ({
  discountedAmount: money(amount),
  sourceDiscountApplication: { targetSelection: extra.targetSelection ?? "ALL" },
  targetType: "LINE_ITEM",
  ...(extra.code ? { code: extra.code } : {}),
  ...(extra.title ? { title: extra.title } : {}),
});

describe("order discounts, as Liquid's cart_level_discount_applications", () => {
  it("sums each order discount across lines and skips line-level and zero ones", () => {
    const lines = [
      {
        orderDiscountAllocations: [
          allocation("10.00", { code: "WELCOME10" }),
          allocation("5.00", { targetSelection: "ENTITLED", title: "Vase promo" }),
        ],
      },
      {
        orderDiscountAllocations: [
          allocation("2.50", { code: "WELCOME10" }),
          allocation("0.00", { title: "Free gift" }),
        ],
      },
      {},
    ];
    expect(orderDiscounts(lines)).toEqual([{ amount: money("12.50"), title: "WELCOME10" }]);
  });

  it("shows nothing for a cart without order discounts", () => {
    expect(orderDiscounts([{ orderDiscountAllocations: [] }])).toEqual([]);
  });

  it("lists the discounts and the discounted total in the drawer and the summary card", () => {
    const summary = source("components/cart/summary.tsx");
    const drawer = functionBody(summary, "CartDrawerTotals");
    expect(drawer).toContain("<OrderDiscountRows");
    expect(drawer).toContain("cart.cost.totalAmount");
    expect(functionBody(summary, "OrderSummaryCard")).toContain("<OrderDiscountRows");
  });
});

describe("cart summary card spacing", () => {
  it("leaves spacing to the parent: no margins on its children", () => {
    const card = functionBody(source("components/cart/summary.tsx"), "OrderSummaryCard");
    expect(card).not.toMatch(/\bm[tby]?-\d/);
  });
});

describe("cart page skeleton", () => {
  const page = source("components/cart/cart-page.tsx");
  const skeleton = functionBody(page, "CartPageSkeleton");

  it("reserves the free shipping bar when it is on", () => {
    expect(skeleton).toContain("showsFreeShippingBar(shopConfig.cart.freeShipping)");
    expect(skeleton).toContain("<FreeShippingBarSkeleton");
  });

  it("matches the item count's 24px line", () => {
    expect(skeleton).toContain('className="h-6 w-16"');
  });
});

describe("search title", () => {
  it("labels the count as Liquid does", () => {
    expect(searchResultsCountLabel(0)).toBe("No results");
    expect(searchResultsCountLabel(1)).toBe("1 result");
    expect(searchResultsCountLabel(1200)).toBe("1,200 results");
  });

  it("renders the query from the URL alone and streams only the count", () => {
    const page = source("app/[locale]/search/page.tsx");
    const title = functionBody(page, "SearchTitle");
    expect(title).not.toMatch(/await[^;]*(contentPromise|resultsPromise)/);
    expect(title).toContain("<SearchTitleCount");
    expect(title).toMatch(/fallback=\{\s*<span[^>]*invisible/);
  });
});

describe("predictive search listbox", () => {
  it("reports expanded whenever a listbox is on screen, recently viewed included", () => {
    const modal = source("components/nav/search-modal.tsx");
    expect(modal).toContain("aria-expanded={isListboxShown}");
    expect(modal).not.toContain("aria-expanded={hasQuery && hasResults}");
  });

  it("is the only provider: the header no longer wraps it in its own", () => {
    expect(source("components/nav/index.tsx")).not.toContain("PredictiveSearchProvider");
  });
});

describe("spacing is owned by parents", () => {
  const files = [
    "app/[locale]/search/page.tsx",
    "components/cart/cart-extras.tsx",
    "components/cart/cart-page.tsx",
    "components/cart/cart-ui.tsx",
    "components/cart/discount-form.tsx",
    "components/cart/empty-state.tsx",
    "components/cart/line-item.tsx",
    "components/cart/overlay.tsx",
    "components/cart/summary.tsx",
    "components/footer/index.tsx",
    "components/nav/search-modal.tsx",
    "components/search/search-content-list.tsx",
    "components/search/search-controls.tsx",
    "components/search/search-no-results.tsx",
  ];

  it.each(files)("%s puts no outer margin on a child", (file) => {
    // Negative margins are breakouts, which the spacing rule allows.
    const margins = source(file).match(
      /(?<=["'`\s])(?:[\w-]+:|\[[^\]]+\]:)*m[tbyse]?-(?!px\b)[\w[\]().%+-]+/g,
    );
    expect(margins ?? []).toEqual([]);
  });
});

describe("cart drawer on a short screen", () => {
  it("scrolls the whole drawer so the footer stays reachable", () => {
    const overlay = source("components/cart/overlay.tsx");
    expect(overlay).toContain("[@media(max-height:36rem)]:overflow-y-auto");
    expect(overlay).toContain("[@media(max-height:36rem)]:overflow-visible");
  });
});
