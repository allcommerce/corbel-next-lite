import { BotIdClient } from "botid/client";
import { LucideProvider } from "lucide-react";
import type { Metadata, Viewport } from "next";

import "../globals.css";
import { Suspense } from "react";

import { ActionBar } from "@/components/action-bar";
import { AgeVerifier } from "@/components/age-verifier";
import { AgentButton } from "@/components/agent/agent-button";
import { AnalyticsComponents } from "@/components/analytics";
import { AnnouncementBar } from "@/components/announcement-bar";
import { BackToTop } from "@/components/back-to-top";
import { CartUI } from "@/components/cart/cart-ui";
import { CartProviderWrapper } from "@/components/cart/context";
import { CartStandardActionsScript } from "@/components/cart/standard-actions";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { MobileBottomNav } from "@/components/nav/mobile-bottom-nav";
import { NewsletterPopup } from "@/components/newsletter/newsletter-popup";
import { SiteSchema } from "@/components/schema/site-schema";
import { botIdProtectedRoutes } from "@/lib/botid";
import { seedCartData } from "@/lib/cart/server";
import { GRID_DENSITY_SCRIPT } from "@/lib/collections/grid-density";
import { colorModeScript, presetThemeColors } from "@/lib/color-mode";
import { shopConfig } from "@/lib/config";
import { locales } from "@/lib/i18n";

import { PRESET_FONT_CLASSES } from "../fonts";

export const ensureStatic = "prefetch";

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const THEME_COLORS = presetThemeColors(shopConfig.theme.preset);

const COLOR_MODE_SCRIPT = colorModeScript(shopConfig.theme.darkModeToggle, THEME_COLORS);

export const viewport: Viewport = {
  themeColor: [
    { color: THEME_COLORS.dark, media: "(prefers-color-scheme: dark)" },
    { color: THEME_COLORS.light, media: "(prefers-color-scheme: light)" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/[locale]">) {
  // Un-awaited: the promise streams to the client provider; never block the shell on it.
  const cartData = seedCartData();
  return (
    // The age gate's boot script adds classes to <html> before hydration.
    <html
      // Liquid's width from first paint; Base UI's scroll lock keeps a stable gutter, so locking does not shift.
      className="[scrollbar-gutter:stable]"
      data-preset={shopConfig.theme.preset}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        {shopConfig.botid.isEnabled && <BotIdClient protect={botIdProtectedRoutes} />}
        <script
          // oxlint-disable-next-line react/no-danger -- a fixed inline script with no shop or visitor input.
          dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }}
        />
        <CartStandardActionsScript />
        <script
          // oxlint-disable-next-line react/no-danger -- a fixed inline script with no shop or visitor input.
          dangerouslySetInnerHTML={{ __html: GRID_DENSITY_SCRIPT }}
        />
      </head>
      <body
        className={`${PRESET_FONT_CLASSES[shopConfig.theme.preset]} flex min-h-dvh flex-col bg-background font-sans leading-(--body-line-height) text-foreground antialiased`}
      >
        <AgeVerifier />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-md focus:bg-background focus:px-5 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:ring-foreground focus:outline-none"
        >
          Skip to content
        </a>
        <SiteSchema />

        {/* Liquid draws every line icon at 1.25 screen px whatever its size (vector-effect: non-scaling-stroke). */}
        <LucideProvider nonScalingStroke strokeWidth={1.25}>
          <CartProviderWrapper cartData={cartData}>
            <AnnouncementBar />
            <Nav />
            {/* One viewport tall only while content streams (a route skeleton marked data-route-skeleton, or a React boundary still pending, whose <template id="B:…"> marker goes once it resolves); resolved pages end at their content as in Liquid. */}
            <main
              id="main-content"
              className="flex flex-1 flex-col min-w-0 outline-none has-[[data-route-skeleton]]:min-h-dvh has-[template[id^='B:']]:min-h-dvh"
              tabIndex={-1}
            >
              {children}
            </main>
            <Footer />
            {shopConfig.bottomNav.isEnabled && (
              <MobileBottomNav
                hideOnScroll={shopConfig.bottomNav.hideOnScroll}
                showAccount={shopConfig.auth.isEnabled}
                showSearch={shopConfig.search.isEnabled}
              />
            )}
            <BackToTop />
            <NewsletterPopup />
            <CartUI />
            <Suspense>
              <ActionBar>{shopConfig.agent.isEnabled && <AgentButton />}</ActionBar>
            </Suspense>
            <Suspense>
              <AnalyticsComponents />
            </Suspense>
          </CartProviderWrapper>
        </LucideProvider>
      </body>
    </html>
  );
}

export const generateMetadata = async (): Promise<Metadata> => {
  return {
    description: `Shop premium products, curated collections, and latest offers from ${shopConfig.site.name}.`,
    generator: shopConfig.site.name,
    metadataBase: new URL(shopConfig.site.url),
    openGraph: {
      images: [{ url: "/og-default.png", width: 1200, height: 628 }],
    },
    title: {
      default: shopConfig.site.name,
      // theme.liquid: {{ page_title }} &ndash; {{ shop.name }}
      template: `%s – ${shopConfig.site.name}`,
    },
  };
};
