import { cn } from "cn";
import type { ReactNode } from "react";

import { MenuLink } from "@/components/nav/menu-link";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Sections } from "@/components/ui/sections";
import { shopConfig } from "@/lib/config";
import { DEFAULT_COPYRIGHT, footerColumnLink, formatCopyright } from "@/lib/footer";
import { getCopyrightYear, getFooterSettings } from "@/lib/footer/server";
import type { FooterVisit } from "@/lib/footer/types";
import { getMenu } from "@/lib/menu/server";
import type { MenuItem } from "@/lib/menu/types";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { paymentMethodsOrShopifyDefault } from "@/lib/payments";
import { getPaymentMethods } from "@/lib/payments/server";
import { isAdminApiConfigured } from "@/lib/shopify/admin/server";

import { CookiePreferencesButton } from "./cookie-preferences";
import { PaymentIcons } from "./payment-icons";
import { SocialLinks } from "./social-links";

export const FOOTER_HANDLE = "footer";

const COLUMN_HEADING = "text-xs font-medium tracking-[0.1em] text-muted-strong uppercase";
const DESKTOP_HEADING = cn(COLUMN_HEADING, "leading-[1.2]");
const BOTTOM_TEXT = "text-xs leading-(--body-line-height) text-muted-strong";

// Shopify's own credit link, as Liquid's `powered_by_link` outputs it.
const POWERED_BY_SHOPIFY_URL =
  "https://www.shopify.com?utm_campaign=poweredby&utm_medium=shopify&utm_source=onlinestore";

export async function Footer() {
  const locale = await getRouteCommerceLocale();
  const [menu, paymentMethods, settings, year] = await Promise.all([
    getMenu({ handle: shopConfig.footer.menuHandle, locale }).catch(() => null),
    getPaymentMethods({ locale }).catch(() => []),
    getFooterSettings({ handle: FOOTER_HANDLE }),
    getCopyrightYear(),
  ]);
  const columns: MenuItem[] = (menu ?? []).slice(0, settings?.visit ? 3 : 4);
  const visit = settings?.visit ?? null;
  const columnCount = columns.length + (visit ? 1 : 0);
  const { socialLinks } = shopConfig.site;
  const showNewsletter = (settings?.showNewsletter ?? true) && isAdminApiConfigured();
  const copyright = formatCopyright(settings?.copyright ?? DEFAULT_COPYRIGHT, {
    shop: shopConfig.site.name,
    year,
  });
  const hasConsentBanner =
    shopConfig.analytics.shopify.consent.isEnabled &&
    shopConfig.analytics.shopify.consent.mode === "default-banner";

  return (
    // Hidden while main streams: a footer that appears where short content ends is not a layout shift, one that moves into view is.
    <footer
      className="bg-background text-foreground [body:has(main_[data-route-skeleton])_&]:invisible [body:has(main_template[id^='B:'])_&]:invisible"
      data-scheme={shopConfig.footer.colorScheme}
    >
      {/* pb-22 clears the fixed agent ActionBar pill when it renders */}
      <Container
        className={cn(
          "pt-8 pb-8 min-[750px]:pt-12 min-[990px]:pt-16",
          shopConfig.agent.isEnabled && "pb-22",
        )}
      >
        <Sections className="gap-8 md:gap-15">
          {/* Liquid: one 2-up grid from 768px (brand | first column, then the rest in pairs), and from 1024px auto-fit 140px tracks with the brand spanning two, so a narrow desktop wraps the last column; 40px gaps. */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
            {/* Liquid trims the logo to its baseline and the description to x-height and baseline, so 32px is the gap the eye sees. */}
            <div className="grid content-start gap-8 lg:col-span-2">
              <Link
                className="relative w-fit pt-2.5 font-heading text-2xl leading-none font-medium tracking-[0.04em] uppercase [text-box:trim-end_cap_alphabetic] after:absolute after:inset-x-0 after:top-0 after:h-11"
                href="/"
              >
                {shopConfig.site.name}
              </Link>
              <p
                className="max-w-70 text-sm leading-[1.6] text-muted-strong [text-box:trim-both_ex_alphabetic] min-[768px]:leading-[calc(1.6em+0.5rem)]"
                data-slot="footer-description"
              >
                {settings?.description || shopConfig.site.description}
              </p>
              {socialLinks.length > 0 && <SocialLinks links={socialLinks} />}
              {showNewsletter && (
                <div className="grid max-w-md gap-3">
                  <h2 className={COLUMN_HEADING}>Letters from the studio</h2>
                  <NewsletterForm buttonLabel="Join" placeholder="Enter your email" />
                </div>
              )}
            </div>
            {columnCount > 0 && (
              <div className="grid border-t border-border md:contents">
                {columns.map((column) => (
                  <FooterMenuColumn column={column} key={column.id} />
                ))}
                {visit && <FooterVisitColumn visit={visit} />}
              </div>
            )}
          </div>
          <div className="flex flex-col items-center gap-6 border-border text-center md:flex-row md:justify-between md:border-t md:pt-13 md:text-start">
            {/* Liquid sets the copyright as rich text, whose paragraph margin leaves 16px under it, also when Powered by Shopify wraps below. */}
            <div
              className="flex flex-wrap justify-center gap-x-4 md:justify-start"
              data-slot="footer-copyright"
            >
              <p className={cn(BOTTOM_TEXT, "pb-4")}>{copyright}</p>
              <p className={BOTTOM_TEXT}>
                <a
                  className="transition-colors hover:text-foreground"
                  href={POWERED_BY_SHOPIFY_URL}
                  rel="nofollow noopener"
                  target="_blank"
                >
                  Powered by Shopify
                </a>
              </p>
            </div>
            <div
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 md:justify-end"
              data-slot="footer-meta"
            >
              {hasConsentBanner && (
                <CookiePreferencesButton
                  className="flex min-h-11 cursor-pointer items-center text-sm text-muted-strong transition-colors hover:text-foreground"
                  label="Cookie preferences"
                />
              )}
              {/* The store's methods, or Shopify's default marks while its gateway reports none, as Liquid. */}
              <PaymentIcons methods={paymentMethodsOrShopifyDefault(paymentMethods)} />
            </div>
          </div>
        </Sections>
      </Container>
    </footer>
  );
}

interface FooterColumnProps {
  /** The column body below the heading. */
  children: ReactNode;
  /** The column heading from 768px; it can be a link, which a summary cannot hold. */
  heading: ReactNode;
  /** Shown first inside the mobile accordion only, such as the heading's own link. */
  mobileLead?: ReactNode;
  title: string;
}

// Two renderings switched by CSS: plain columns from 768px, a closed native accordion below, so neither needs a script.
function FooterColumn({ children, heading, mobileLead, title }: FooterColumnProps) {
  return (
    <div className="border-b border-border md:border-0" data-slot="footer-column">
      <div className="hidden content-start gap-5 md:grid">
        {heading}
        {children}
      </div>
      <details className="group/column md:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 [&::-webkit-details-marker]:hidden">
          <span className={cn(COLUMN_HEADING, "text-foreground")}>{title}</span>
          <span
            aria-hidden="true"
            className="relative size-3.5 shrink-0 opacity-85 before:absolute before:top-[calc(50%-1px)] before:left-0 before:h-[1.5px] before:w-3.5 before:bg-foreground after:absolute after:top-0 after:left-[calc(50%-1px)] after:h-3.5 after:w-[1.5px] after:bg-foreground after:transition-[scale] after:duration-150 group-open/column:after:scale-y-0 motion-reduce:after:transition-none"
          />
        </summary>
        <div className="grid pb-3">
          {mobileLead}
          {children}
        </div>
      </details>
    </div>
  );
}

const MENU_LEAF =
  "flex min-h-11 items-center text-sm text-muted-strong transition-colors hover:text-foreground";

function FooterMenuColumn({ column }: { column: MenuItem }) {
  const columnLink = footerColumnLink(column);
  return (
    <FooterColumn
      heading={
        column.url ? (
          <MenuLink
            url={column.url}
            className={cn(DESKTOP_HEADING, "block transition-opacity hover:opacity-70")}
          >
            {column.title}
          </MenuLink>
        ) : (
          <h3 className={DESKTOP_HEADING}>{column.title}</h3>
        )
      }
      mobileLead={
        columnLink ? (
          <MenuLink url={columnLink} className={MENU_LEAF}>
            {column.title}
          </MenuLink>
        ) : null
      }
      title={column.title}
    >
      {column.items.length > 0 && (
        <ul className="grid">
          {column.items.map((leaf) => (
            <li key={leaf.id}>
              <MenuLink url={leaf.url} className={MENU_LEAF}>
                {leaf.title}
              </MenuLink>
            </li>
          ))}
        </ul>
      )}
    </FooterColumn>
  );
}

function FooterVisitColumn({ visit }: { visit: FooterVisit }) {
  return (
    <FooterColumn
      heading={visit.heading ? <h3 className={DESKTOP_HEADING}>{visit.heading}</h3> : null}
      title={visit.heading || "Visit us"}
    >
      {/* Liquid's column text: the first line centred in a 44px row, level with a link column's first item, then paragraphs 8px apart. */}
      <div className="grid gap-2 py-[calc((2.75rem-1lh)/2)] text-sm leading-[1.6] text-muted-strong">
        {visit.lines.map((line, index) => (
          <p key={`${index}-${line}`}>{line}</p>
        ))}
        {visit.link && (
          <p>
            {/* The line keeps the text's height; the target reaches past it to 44px. */}
            <Link
              className="relative cursor-pointer text-brand underline underline-offset-4 transition-opacity after:absolute after:inset-x-0 after:-inset-y-[calc((2.75rem-1lh)/2)] after:content-[''] hover:opacity-80"
              href={visit.link.href}
            >
              {visit.link.label}
            </Link>
          </p>
        )}
      </div>
    </FooterColumn>
  );
}
