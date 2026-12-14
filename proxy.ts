import {
  handleShopifyRedirects,
  handleShopifyRoutes,
  type ShopifyRequestContext,
  type StorefrontClient,
} from "@shopify/hydrogen";
import {
  createCustomerAccountServerHandlers,
  CUSTOMER_ACCOUNT_AUTHORIZE_PATH,
  CUSTOMER_ACCOUNT_LOGIN_PATH,
  CUSTOMER_ACCOUNT_LOGOUT_PATH,
  CUSTOMER_ACCOUNT_REFRESH_PATH,
} from "@shopify/hydrogen/customer-account";
import { NextResponse, type NextRequest } from "next/server";

import {
  createCustomerRequestContext,
  createCustomerSessionManager,
  forwardCustomerRefreshAttempt,
  getCustomerRequestOrigin,
  getHydrogenCustomerSession,
} from "@/lib/auth/request";
import { isMissingBlog, isMissingBlogArticle } from "@/lib/blog/request";
import { BUY_NOW_API_PATH } from "@/lib/cart";
import {
  buyNowHandlers,
  cartHandlers,
  createCustomerBuyNowHandlers,
  createCustomerCartHandlers,
} from "@/lib/cart/request";
import { isMissingCollection } from "@/lib/collections/request";
import { shopConfig } from "@/lib/config";
import { defaultLocale, getCommerceLocale } from "@/lib/i18n";
import { isStorefrontRoute, localizePath, MISSING_PATH, routeLocale } from "@/lib/i18n/request";
import { getMarkdownRewritePath } from "@/lib/markdown/representation";
import { isMissingShopifyPage } from "@/lib/pages/request";
import { isMissingProduct } from "@/lib/product/request";
import { predictiveSearchHandlers } from "@/lib/search/request";
import { SHOPIFY_ROUTE_TEMPLATES } from "@/lib/shopify/routing";
import { createRequestStorefrontClient } from "@/lib/shopify/storefront/server";

const AUTH_PATHS = new Set<string>([
  CUSTOMER_ACCOUNT_AUTHORIZE_PATH,
  CUSTOMER_ACCOUNT_LOGIN_PATH,
  CUSTOMER_ACCOUNT_LOGOUT_PATH,
  CUSTOMER_ACCOUNT_REFRESH_PATH,
]);

export async function proxy(request: NextRequest): Promise<Response> {
  const pathname = request.nextUrl.pathname;
  const requestContext = createCustomerRequestContext(request, getCommerceLocale());
  const isAuthPath = shopConfig.auth.isEnabled && AUTH_PATHS.has(pathname);
  const customerSession =
    isAuthPath ||
    (shopConfig.auth.isEnabled && (pathname === "/api/cart" || pathname === BUY_NOW_API_PATH))
      ? await getHydrogenCustomerSession()
      : undefined;

  const routeOptions = {
    rateLimitHandling: "response" as const,
    request,
    requestContext,
    routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    storefrontClient: createRequestStorefrontClient(requestContext),
  };
  const shopifyRoute = customerSession
    ? handleShopifyRoutes({
        ...routeOptions,
        handlers: customerHandlers(customerSession, isAuthPath),
        sessionManager: createCustomerSessionManager(request),
      })
    : handleShopifyRoutes({
        ...routeOptions,
        handlers: [cartHandlers, buyNowHandlers, predictiveSearchHandlers],
      });
  if (shopifyRoute) return shopifyRoute;

  const localeRoute = routeLocale(request.nextUrl, defaultLocale);
  if (localeRoute.type === "redirect") {
    const target = new URL(localeRoute.location, request.nextUrl.origin);
    if (target.origin !== request.nextUrl.origin) return new NextResponse(null, { status: 400 });
    const response = NextResponse.redirect(target, 308);
    requestContext.applyResponseHeaders(response.headers);
    return response;
  }

  const headers = requestContext.getForwardedRequestHeaders();
  const markdownPath = getMarkdownRewritePath(request);
  // Content routes stream their prerendered shell with a 200 before their own notFound() runs; check the public path.
  const isMissing =
    !markdownPath &&
    localeRoute.type === "rewrite" &&
    (!isStorefrontRoute(pathname) ||
      (await isMissingDocument(request, routeOptions.storefrontClient)));
  if (isMissing && shopConfig.redirects.shopifyNotFound.isEnabled) {
    // A renamed handle has a Shopify URL redirect, which must answer 301 rather than a 404 page.
    const redirect = await handleShopifyRedirects(routeOptions);
    if (redirect) return redirect;
  }
  const response = markdownPath
    ? NextResponse.rewrite(new URL(`${markdownPath}${request.nextUrl.search}`, request.url), {
        request: { headers },
      })
    : isMissing
      ? // No `status: 404` here: Vercel answers a 404 rewrite with its bare 404 page; the missing route sets the 404 itself.
        NextResponse.rewrite(new URL(localizePath(defaultLocale, MISSING_PATH), request.url), {
          request: { headers },
        })
      : localeRoute.type === "rewrite"
        ? NextResponse.rewrite(new URL(localeRoute.pathname, request.url), {
            request: { headers: forwardCustomerRefreshAttempt(request.nextUrl, headers) },
          })
        : NextResponse.next({ request: { headers } });
  applyProxyResponseHeaders(requestContext, response.headers);
  return response;
}

// Next.js drops a route handler's Link header whenever the proxy sets Link, so keep Hydrogen's UCP Link off pass-through responses.
function applyProxyResponseHeaders(
  requestContext: Pick<ShopifyRequestContext, "applyResponseHeaders">,
  headers: Headers,
) {
  const link = headers.get("link");
  requestContext.applyResponseHeaders(headers);
  if (link === null) headers.delete("link");
  else headers.set("link", link);
}

async function isMissingDocument(
  request: Request,
  storefrontClient: Pick<StorefrontClient, "graphql">,
): Promise<boolean> {
  return (
    (await isMissingShopifyPage(request, storefrontClient)) ||
    (await isMissingProduct(request, storefrontClient)) ||
    (await isMissingCollection(request, storefrontClient)) ||
    (await isMissingBlog(request, storefrontClient)) ||
    (await isMissingBlogArticle(request, storefrontClient))
  );
}

function customerHandlers(
  customerSession: Awaited<ReturnType<typeof getHydrogenCustomerSession>>,
  isAuthPath: boolean,
) {
  const cart = createCustomerCartHandlers(customerSession);
  if (!isAuthPath)
    return [cart, createCustomerBuyNowHandlers(customerSession), predictiveSearchHandlers];

  const auth = createCustomerAccountServerHandlers({
    cartServerHandlers: cart,
    customerSession,
    defaultPostLoginRedirectPathname: "/account",
    loginFailedRedirectPath: "/account/sign-in-failed",
    origin: getCustomerRequestOrigin,
    postLogoutRedirectUri: "/",
  });
  return [auth, cart, predictiveSearchHandlers];
}

export const config = {
  matcher: [
    "/api/cart",
    "/api/cart/:operation(buy-now)",
    "/api/predictive-search",
    "/api/mcp",
    "/api/ucp/mcp",
    "/api/:apiVersion(unstable|2\\d{3}-\\d{2})/graphql.json",
    "/__shopify/:path*",
    "/.well-known/:path*",
    "/agent/:action(handoff|buyer-claims).:format",
    "/cart.:format(js|json)",
    "/cart/:operation(add|update|change|clear).:format(js|json)",
    "/:page(index|search).md",
    "/:resource(collections|products)/:handle.md",
    // App Route Handlers under /api (webhooks, revalidation), Eve, internals and dotted files skip the locale rewrite.
    "/((?!api(?:/|$)|eve(?:/|$)|_eve_internal(?:/|$)|_next/static|_next/image|_next/data|_vercel|favicon.ico|.*\\..*).*)",
  ],
};
