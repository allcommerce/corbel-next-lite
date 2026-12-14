import Image from "next/image";
import { type ReactNode, Suspense } from "react";

import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { getShopBrand } from "@/lib/brand/server";
import type { ShopBrand } from "@/lib/brand/types";
import { shopConfig } from "@/lib/config";
import { findMegaMenu, isMegaPanel } from "@/lib/menu";
import { getMegaMenus, getMenu } from "@/lib/menu/server";
import type { MegaMenu, MenuItem } from "@/lib/menu/types";
import { getRouteCommerceLocale } from "@/lib/params/server";

import { NavAccount, NavAccountFallback } from "./account";
import { CartIcon, CartIconFallback } from "./cart";
import { ColorModeToggle } from "./color-mode-toggle";
import { DesktopMenu } from "./desktop-menu";
import { MegaDrawerPromo, MegaPanel } from "./mega-panel";
import { HeaderMenuFit } from "./menu-fit";
import { MENU_FIT_SCRIPT } from "./menu-fit-measure";
import { MobileMenu } from "./mobile-menu";
import { NavScrollState } from "./scroll-state";
import { SearchModal } from "./search-modal";

export async function Nav() {
  const locale = await getRouteCommerceLocale();
  const [brand, menu, megaMenus] = await Promise.all([
    // Fall back outside the cached read so a Shopify outage is never cached as "no logo".
    getShopBrand().catch((): ShopBrand => ({ logo: null })),
    getMenu({ handle: shopConfig.header.menuHandle, locale }).catch(() => null),
    getMegaMenus({ locale }).catch((): MegaMenu[] => []),
  ]);
  const items: MenuItem[] = menu ?? [
    { id: "default-nav-shop", image: null, items: [], title: "Shop", url: "/collections/all" },
  ];
  const megaPanels: Record<string, ReactNode> = {};
  const drawerPromos: Record<string, ReactNode> = {};
  for (const item of items) {
    const megaMenu = findMegaMenu(item, megaMenus);
    if (!isMegaPanel(item, megaMenu)) continue;
    // Panels stay hidden until opened, so their collection reads stream without moving the header.
    megaPanels[item.id] = (
      <Suspense fallback={null}>
        <MegaPanel item={item} megaMenu={megaMenu} />
      </Suspense>
    );
    if (megaMenu) {
      drawerPromos[item.id] = (
        <Suspense fallback={null}>
          <MegaDrawerPromo item={item} megaMenu={megaMenu} />
        </Suspense>
      );
    }
  }
  return (
    // Liquid's .header-wrapper carries the hairline: the header landmark is the 64px band, the wrapper 65px.
    <div
      className="sticky top-0 z-30 w-full border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] transition-[background-color,border-color,color,box-shadow] duration-250"
      data-scheme={shopConfig.header.colorScheme}
      id="nav-outer"
    >
      <NavScrollState targetId="nav-outer" />
      <header>
        {/* data-nav-row is set by MENU_FIT_SCRIPT before the first paint and by HeaderMenuFit after, never by React. */}
        <Container
          className="flex h-16 items-center gap-2.5 lg:gap-5 lg:data-nav-row:h-auto lg:data-nav-row:flex-wrap lg:data-nav-row:gap-y-0"
          suppressHydrationWarning
        >
          <Link className="flex min-w-0 items-center shrink-0 lg:in-data-nav-row:h-11" href="/">
            {brand.logo ? (
              // The logo keeps its aspect ratio at the header height; a text wordmark stands in without one.
              <Image
                alt={brand.logo.altText}
                className="h-auto max-h-8 w-auto max-w-[40vw] object-contain md:max-h-9 md:max-w-60"
                height={brand.logo.height || 64}
                sizes="100vw"
                src={brand.logo.url}
                width={brand.logo.width || 256}
              />
            ) : (
              // Liquid's .header__logo-text below 1024px: sized to the viewport up to the 22px icons, its caps evened out across heading fonts.
              <span className="font-heading text-[clamp(1rem,5.6vw,1.375rem)] leading-[1.05] font-medium tracking-[0.04em] uppercase max-lg:[font-size-adjust:cap-height_0.68] lg:text-2xl">
                {shopConfig.site.name}
              </span>
            )}
          </Link>

          <DesktopMenu items={items} megaPanels={megaPanels} />

          {/* Liquid's .header__actions: one 44px track per icon, no gap, the last track flush with the content edge, so the 22px glyphs sit 22px apart. */}
          <div className="ml-auto flex shrink-0 items-center" data-slot="header-actions">
            {shopConfig.theme.darkModeToggle && <ColorModeToggle />}
            {shopConfig.search.isEnabled && <SearchModal country={locale.country} />}
            {shopConfig.auth.isEnabled && (
              <Suspense fallback={<NavAccountFallback />}>
                <NavAccount />
              </Suspense>
            )}
            <Suspense fallback={<CartIconFallback />}>
              <CartIcon />
            </Suspense>
            <MobileMenu items={items} promos={drawerPromos} />
          </div>
          <script
            // oxlint-disable-next-line react/no-danger -- a fixed inline script with no shop or visitor input.
            dangerouslySetInnerHTML={{ __html: MENU_FIT_SCRIPT }}
          />
          <HeaderMenuFit />
        </Container>
      </header>
    </div>
  );
}
