import { readFileSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { BUY_NOW_API_PATH } from "@/lib/cart";
import { buyNow } from "@/lib/cart/request";

const ORIGIN = "https://shop.example";
const VARIANT = "gid://shopify/ProductVariant/42";
const PLAN = "gid://shopify/SellingPlan/7";
const graphql = vi.fn();

function context(body: unknown, headers: Record<string, string> = { origin: ORIGIN }) {
  return {
    request: new Request(`${ORIGIN}${BUY_NOW_API_PATH}`, {
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        cookie: "cart=gid%3A%2F%2Fshopify%2FCart%2Fmine",
        ...headers,
      },
      method: "POST",
    }),
    requestContext: { i18n: { country: "CA", language: "EN" } },
    storefrontClient: { graphql: (...args: unknown[]) => graphql(...args) },
  } as never;
}
const created = (checkoutUrl: string) => ({
  data: { cartCreate: { cart: { checkoutUrl, id: "gid://shopify/Cart/other" }, userErrors: [] } },
});

describe("buy it now on the cart route", () => {
  beforeEach(() => graphql.mockReset());

  it("is a POST under the Hydrogen cart route", () => {
    expect(BUY_NOW_API_PATH).toBe("/api/cart/buy-now");
    const proxy = readFileSync(join(process.cwd(), "proxy.ts"), "utf8");
    expect(proxy).toContain("buyNowHandlers");
    expect(proxy).toContain('"/api/cart/:operation(buy-now)"');
  });

  it("creates a separate cart of only the chosen line, in the shopper's market, and sets no cart cookie", async () => {
    graphql.mockResolvedValueOnce(created(`${ORIGIN}/cart/c/t?key=k`));
    const result = await buyNow(context({ merchandiseId: VARIANT, quantity: 2 }));
    expect(result).toEqual({ data: { checkoutUrl: `${ORIGIN}/cart/c/t?key=k` }, type: "json" });
    expect(result).not.toHaveProperty("headers");
    expect(graphql).toHaveBeenCalledTimes(1);
    const [query, { variables }] = graphql.mock.calls[0];
    expect(String(query)).toContain("cartCreate");
    expect(variables.input).toEqual({
      buyerIdentity: { countryCode: "CA" },
      lines: [{ merchandiseId: VARIANT, quantity: 2 }],
    });
    expect(JSON.stringify(variables)).not.toContain("Cart/mine");
  });

  it("carries the chosen selling plan and a signed-in buyer", async () => {
    graphql.mockResolvedValueOnce(created(`${ORIGIN}/cart/c/u?key=k`));
    await buyNow(
      context({ merchandiseId: VARIANT, quantity: 1, sellingPlanId: PLAN }),
      async () => "token-1",
    );
    expect(graphql.mock.calls[0][1].variables.input).toEqual({
      buyerIdentity: { countryCode: "CA", customerAccessToken: "token-1" },
      lines: [{ merchandiseId: VARIANT, quantity: 1, sellingPlanId: PLAN }],
    });
  });

  it("refuses anything but one strict line, without calling Shopify", async () => {
    for (const body of [
      { merchandiseId: "gid://shopify/ProductVariant/", quantity: 1 },
      { merchandiseId: "gid://shopify/ProductVariant/12x", quantity: 1 },
      { merchandiseId: "gid://shopify/Product/1", quantity: 1 },
      { merchandiseId: VARIANT, quantity: 0 },
      { merchandiseId: VARIANT, quantity: 1000 },
      { merchandiseId: VARIANT, quantity: 1.5 },
      { merchandiseId: VARIANT, quantity: "1" },
      { merchandiseId: VARIANT, quantity: 1, sellingPlanId: "gid://shopify/SellingPlan/" },
      { merchandiseId: VARIANT, quantity: 1, cartId: "gid://shopify/Cart/mine" },
      [{ merchandiseId: VARIANT, quantity: 1 }],
      "not json",
    ]) {
      expect(await buyNow(context(body))).toMatchObject({
        error: { code: "INVALID_LINE" },
        status: 400,
        type: "error",
      });
    }
    expect(graphql).not.toHaveBeenCalled();
  });

  it("answers only same-origin requests", async () => {
    const result = await buyNow(
      context({ merchandiseId: VARIANT, quantity: 1 }, { origin: "https://evil.example" }),
    );
    expect(result).toMatchObject({ status: 403, type: "error" });
    expect(graphql).not.toHaveBeenCalled();
  });

  it("reports Shopify's refusal instead of a checkout", async () => {
    graphql.mockResolvedValueOnce({
      data: { cartCreate: { cart: null, userErrors: [{ message: "Only 1 left" }] } },
    });
    expect(await buyNow(context({ merchandiseId: VARIANT, quantity: 3 }))).toMatchObject({
      error: { message: "Only 1 left" },
      type: "error",
    });
    graphql.mockRejectedValueOnce(new Error("network"));
    expect(await buyNow(context({ merchandiseId: VARIANT, quantity: 1 }))).toMatchObject({
      error: { message: expect.stringMatching(/try again/i) },
      status: 502,
      type: "error",
    });
  });
});

describe("buy it now button", () => {
  const buttons = readFileSync(
    join(process.cwd(), "components/product-detail/buy-buttons.tsx"),
    "utf8",
  );

  it("posts to the cart route on its own, never the add to cart form or a Server Action", () => {
    const at = buttons.indexOf('data-slot="buy-it-now"');
    const button = buttons.slice(at - 400, at + 200);
    expect(button).toContain('type="button"');
    expect(button).toContain("onClick={startBuyItNow}");
    expect(buttons).toContain("fetch(BUY_NOW_API_PATH");
    expect(buttons).not.toContain("@/lib/cart/action");
    expect(readFileSync(join(process.cwd(), "lib/cart/action.ts"), "utf8")).not.toContain("buyNow");
  });
});
