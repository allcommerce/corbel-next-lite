import { isEnabledLocale } from "@/lib/i18n";

/** Past this depth, scrolling down tucks the bar away and scrolling up brings it back, as in the Liquid theme. */
export const BOTTOM_NAV_HIDE_AFTER = 200;

// Ignores jitter and momentum wobble so the bar does not flicker.
const SCROLL_DELTA = 4;

/** The bar's next state; the anchor stays put until the scroll moves past the dead band, so slow scrolls add up. */
export function nextBottomNavState(
  state: { anchorY: number; hidden: boolean },
  y: number,
): { anchorY: number; hidden: boolean } {
  if (y <= BOTTOM_NAV_HIDE_AFTER) return { anchorY: y, hidden: false };
  if (y > state.anchorY + SCROLL_DELTA) return { anchorY: y, hidden: true };
  if (y < state.anchorY - SCROLL_DELTA) return { anchorY: y, hidden: false };
  return state;
}

export type BottomNavTab = "account" | "cart" | "home" | "search";

/** The tab a path belongs to; the Cart tab opens a drawer but is current on the cart page, as in Liquid. */
export function currentBottomNavTab(rawPathname: string | null): BottomNavTab | null {
  if (rawPathname === null) return null;
  // usePathname() can report the proxy's rewritten /[locale]/… route rather than the public path.
  const [, first = "", ...rest] = rawPathname.split("/");
  const pathname = isEnabledLocale(first) ? `/${rest.join("/")}` : rawPathname;
  if (pathname === "/") return "home";
  if (pathname === "/cart") return "cart";
  if (pathname === "/search" || pathname.startsWith("/search/")) return "search";
  if (pathname === "/account" || pathname.startsWith("/account/")) return "account";
  return null;
}
