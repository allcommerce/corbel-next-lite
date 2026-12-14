import { isEnabledLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/types";

/** Internal path the proxy rewrites hard 404s to; `app/[locale]/[...missing]` answers 404 with the branded not-found page. */
export const MISSING_PATH = "/_missing";

export type LocaleRoute =
  | { location: string; type: "redirect" }
  | { pathname: string; type: "rewrite" }
  | { type: "unlocalized" };

// The public paths `app/[locale]` serves; tests/unit/markets.test.ts checks every page against this list.
const STOREFRONT_ROUTES = [
  /^\/$/,
  /^\/account(?:\/(?:addresses|orders(?:\/[^/]+)?|profile|sign-in-failed))?\/?$/,
  /^\/blogs\/[^/]+(?:\/[^/]+|\/tagged\/[^/]+)?\/?$/,
  /^\/(?:cart|search)\/?$/,
  /^\/collections(?:\/[^/]+)?\/?$/,
  /^\/(?:pages|policies|products)\/[^/]+\/?$/,
];

/** False for a path no storefront page serves: the catch-all would render the not-found page with a 200. */
export function isStorefrontRoute(pathname: string): boolean {
  if (pathname === MISSING_PATH) return false;
  return STOREFRONT_ROUTES.some((route) => route.test(pathname));
}

export function localizePath(locale: Locale, pathname: string, search = ""): string {
  return `/${locale}${pathname === "/" ? "" : pathname}${search}`;
}

function stripLocalePrefix(pathname: string): string | null {
  const segment = pathname.split("/")[1];
  if (!isEnabledLocale(segment)) return null;
  // Collapse leading slashes and backslashes: `//evil.com` or `/\evil.com` would be an off-site Location.
  return `/${pathname.slice(segment.length + 1).replace(/^[/\\]+/, "")}`;
}

/** Where the proxy sends a storefront request: clean public URLs rewrite to the cookie's locale, prefixed ones redirect back. */
export function routeLocale(
  url: { pathname: string; search: string },
  locale: Locale,
): LocaleRoute {
  const { pathname, search } = url;
  if (pathname === "/api" || pathname.startsWith("/api/")) return { type: "unlocalized" };
  const clean = stripLocalePrefix(pathname);
  if (clean !== null) return { location: `${clean}${search}`, type: "redirect" };
  return { pathname: localizePath(locale, pathname, search), type: "rewrite" };
}
