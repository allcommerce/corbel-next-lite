import {
  cartQueries,
  createCartServerHandlers,
  createShopifyRouteHandler,
  type ShopifyRouteHandlerContext,
} from "@shopify/hydrogen";
import type { WritableCustomerSessionManager } from "@shopify/hydrogen/customer-account";
import { z } from "zod";

import type { getHydrogenCustomerSession } from "@/lib/auth/request";
import { BUY_NOW_API_PATH } from "@/lib/cart";
import { CART_FRAGMENT } from "@/lib/shopify/fragments/cart";

export const cartHandlers = createCartServerHandlers({
  fragment: CART_FRAGMENT,
  rateLimitHandling: "response",
});

export function createCustomerCartHandlers(
  customerSession: Awaited<ReturnType<typeof getHydrogenCustomerSession>>,
) {
  return createCartServerHandlers({
    customerSession,
    fragment: CART_FRAGMENT,
    rateLimitHandling: "response",
  });
}

const buyNowLineSchema = z.strictObject({
  merchandiseId: z.string().regex(/^gid:\/\/shopify\/ProductVariant\/\d+$/),
  quantity: z.int().min(1).max(999),
  sellingPlanId: z
    .string()
    .regex(/^gid:\/\/shopify\/SellingPlan\/\d+$/)
    .optional(),
});

const BUY_NOW_FAILED = "We couldn't start checkout. Please try again.";

type BuyNowContext = Pick<
  ShopifyRouteHandlerContext,
  "request" | "requestContext" | "storefrontClient"
>;

/**
 * Shopify's Buy it now: a new cart of just this line, in the shopper's market and signed-in buyer, answered with its
 * checkout. Nothing about it is stored, so the shopper's own cart and its cookie stay as they were.
 */
export async function buyNow(
  { request, requestContext, storefrontClient }: BuyNowContext,
  getCustomerAccessToken: () => Promise<string | undefined> = async () => undefined,
) {
  const origin = request.headers.get("origin");
  if (
    (origin !== null && origin !== new URL(request.url).origin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return {
      error: { code: "FORBIDDEN", message: BUY_NOW_FAILED },
      status: 403,
      type: "error" as const,
    };
  }
  const line = buyNowLineSchema.safeParse(await request.json().catch(() => null));
  if (!line.success) {
    return {
      error: { code: "INVALID_LINE", message: BUY_NOW_FAILED },
      status: 400,
      type: "error" as const,
    };
  }
  try {
    const customerAccessToken = await getCustomerAccessToken().catch(() => undefined);
    const { data, errors } = await storefrontClient.graphql(cartQueries.cartCreate, {
      variables: {
        input: {
          buyerIdentity: {
            countryCode: requestContext.i18n.country,
            ...(customerAccessToken ? { customerAccessToken } : {}),
          },
          lines: [line.data],
        },
      },
    });
    const userError = data?.cartCreate?.userErrors?.[0]?.message;
    if (userError) {
      return { error: { code: "CART", message: userError }, status: 422, type: "error" as const };
    }
    const checkoutUrl = data?.cartCreate?.cart?.checkoutUrl;
    if (errors?.length || !checkoutUrl) throw new Error("Cart creation returned no checkout");
    return { data: { checkoutUrl }, type: "json" as const };
  } catch {
    return {
      error: { code: "CART", message: BUY_NOW_FAILED },
      status: 502,
      type: "error" as const,
    };
  }
}

/** The Buy it now route for guests, or every shopper while customer accounts are off. */
export const buyNowHandlers = {
  buyNow: createShopifyRouteHandler(BUY_NOW_API_PATH, "POST", (context: BuyNowContext) =>
    buyNow(context),
  ),
};

/** With customer accounts on, a signed-in shopper checks out as themselves. */
export function createCustomerBuyNowHandlers(
  customerSession: Awaited<ReturnType<typeof getHydrogenCustomerSession>>,
) {
  return {
    buyNow: createShopifyRouteHandler(
      BUY_NOW_API_PATH,
      "POST",
      (context: BuyNowContext & { sessionManager: WritableCustomerSessionManager }) =>
        buyNow(context, () =>
          customerSession.getOrRefreshAccessToken(context.sessionManager, context.requestContext),
        ),
    ),
  };
}
