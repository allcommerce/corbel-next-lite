import { cn } from "cn";
import { ArrowRight } from "lucide-react";
import Image from "next/image";

import { Container } from "@/components/ui/container";
import {
  getCollection,
  getCollectionResults,
  getCollectionsListing,
} from "@/lib/collections/server";
import {
  hasMegaPromo,
  hasMegaPromoCard,
  MEGA_COLUMN_PRODUCT_LIMIT,
  megaFallbackLinks,
  megaMenuColumns,
  megaPromoAspectRatio,
  pickColumnProducts,
  pickFeaturedProducts,
  shopAllLabel,
} from "@/lib/menu";
import type { MegaMenu, MegaMenuColumn, MenuItem } from "@/lib/menu/types";
import { formatPrice } from "@/lib/money";
import { getRouteCommerceLocale } from "@/lib/params/server";
import type { ProductCard } from "@/lib/product/types";

import { MenuLink } from "./menu-link";

const FOCUS_RING =
  "rounded-xs outline-offset-2 outline-current focus-visible:outline-2 focus-visible:outline-solid";

// component-snippets.css .link-arrow: a secondary-coloured underline that takes the text colour on hover.
const LINK_ARROW_CLASS =
  "inline-flex w-fit items-center gap-2 underline decoration-muted-foreground decoration-1 underline-offset-4 transition-[text-decoration-color] hover:decoration-current motion-reduce:transition-none";

// .mega-menu-panel__shop-all: the footer's caps links.
const SHOP_ALL_CLASS = cn(
  LINK_ARROW_CLASS,
  "text-xs font-medium tracking-[0.06em] uppercase",
  FOCUS_RING,
);

interface ColumnProducts {
  hasMore: boolean;
  products: ProductCard[];
}

interface FeaturedCollection {
  products: ProductCard[];
  title: string;
  url: string;
}

interface MegaPanelProps {
  item: MenuItem;
  megaMenu: MegaMenu | null;
}

/** Desktop mega panel: link columns, the promo card with featured products, and the shop-all row. */
export async function MegaPanel({ item, megaMenu }: MegaPanelProps) {
  const columns = megaMenuColumns(item);
  const [columnProducts, featured, shopCollections] = await Promise.all([
    Promise.all(
      columns.map((column) =>
        column.productsFrom
          ? columnProductsOf(column.productsFrom)
          : Promise.resolve({ hasMore: false, products: [] }),
      ),
    ),
    megaMenu ? getFeaturedCollection(megaMenu) : Promise.resolve(null),
    columns.some((column) => column.fillsWithCollections)
      ? getShopCollections()
      : Promise.resolve([]),
  ]);
  const populated = new Set(
    shopCollections
      .filter((collection) => collection.thumbnailProductId)
      .map((collection) => collection.handle),
  );
  const showPromo = megaMenu !== null && hasMegaPromo(megaMenu);
  // Liquid's footer always links the trigger's own page, even when a column links it too.
  const landingUrl = isPlaceholderUrl(item.url) ? null : item.url;

  return (
    // Two rows of product columns can outgrow short or zoomed viewports; the panel scrolls instead of hiding links.
    // component-mega-menu.css .mega-menu-panel__inner: three link columns and a 10% wider aside on one grid, the
    // footer row under them; 1024–1279px evens the four tracks and tightens the gaps.
    <div className="max-h-[calc(100svh-7rem)] overflow-y-auto overscroll-contain py-6 max-xl:py-5">
      <Container
        className={cn(
          "grid items-start gap-x-8 gap-y-4 max-xl:gap-x-5",
          showPromo && "grid-cols-[1fr_1fr_1fr_1.1fr] max-xl:grid-cols-4",
        )}
      >
        <div
          className={cn(
            "grid grid-cols-3 content-start gap-x-8 gap-y-4",
            showPromo && "col-span-3",
          )}
        >
          {columns.map((column, index) => {
            const products = columnProducts[index];
            return (
              <MegaColumn
                column={column}
                fallbackLinks={
                  column.fillsWithCollections && products.products.length === 0
                    ? megaFallbackLinks({
                        column: column.item,
                        populated,
                        shopCollections,
                        siblings: item.items,
                      })
                    : null
                }
                key={column.item.id}
                products={products}
                showThumbnails={megaMenu?.showThumbnails ?? false}
              />
            );
          })}
        </div>
        {showPromo && (
          <aside
            aria-label={megaMenu.heading || item.title}
            className="min-w-0 border-s border-border ps-6"
          >
            <MegaPromo featured={featured} item={item} megaMenu={megaMenu} />
          </aside>
        )}
        {(landingUrl || featured) && (
          <div className="col-span-full flex flex-wrap items-center justify-between gap-4 border-t border-border pt-3">
            {landingUrl && (
              <MenuLink className={SHOP_ALL_CLASS} url={landingUrl}>
                {shopAllLabel(item.title)}
                <ArrowRight aria-hidden="true" className="size-4" />
              </MenuLink>
            )}
            {featured && (
              <MenuLink className={cn(SHOP_ALL_CLASS, "ml-auto")} url={featured.url}>
                {shopAllLabel(featured.title)}
                <ArrowRight aria-hidden="true" className="size-4" />
              </MenuLink>
            )}
          </div>
        )}
      </Container>
    </div>
  );
}

/** The promo card for the mobile drawer's sub-screen of the same menu item. */
export async function MegaDrawerPromo({ item, megaMenu }: { item: MenuItem; megaMenu: MegaMenu }) {
  if (!hasMegaPromo(megaMenu)) return null;
  const featured = await getFeaturedCollection(megaMenu);
  return (
    <div className="px-6 py-8">
      <MegaPromo featured={featured} item={item} labelFeatured megaMenu={megaMenu} />
    </div>
  );
}

function isPlaceholderUrl(url: string): boolean {
  return url === "/" || url.startsWith("#");
}

interface MegaColumnProps {
  column: MegaMenuColumn;
  /** Other collections listed when a `/collections` column has nothing of its own; null otherwise. */
  fallbackLinks: { title: string; url: string }[] | null;
  products: ColumnProducts;
  showThumbnails: boolean;
}

// .mega-menu-panel__link: text colour, an underline that fades in on hover (component-header.css).
const COLUMN_LINK_CLASS = cn(
  "flex items-center gap-3 py-1 text-sm leading-[1.4] text-foreground underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] hover:decoration-current motion-reduce:transition-none",
  FOCUS_RING,
);

const COLUMN_MORE_CLASS = cn(LINK_ARROW_CLASS, "py-1 text-sm leading-[1.4]", FOCUS_RING);

interface ColumnLink {
  id: string;
  image?: MenuItem["image"];
  title: string;
  url: string;
}

/** A column lists its own links; else its collection's products, "Shop all" only past the limit; else other collections. */
function columnBody(
  column: MegaMenuColumn,
  products: ColumnProducts,
  fallbackLinks: { title: string; url: string }[] | null,
): { listed: ColumnLink[]; moreLabel: string | null } {
  if (column.links.length > 0) return { listed: column.links, moreLabel: null };
  if (products.products.length > 0) {
    return {
      listed: products.products.map((product) => ({
        id: product.id,
        title: product.title,
        url: `/products/${product.handle}`,
      })),
      moreLabel: products.hasMore ? shopAllLabel(column.item.title) : null,
    };
  }
  if (!fallbackLinks || fallbackLinks.length === 0) return { listed: [], moreLabel: null };
  return {
    listed: fallbackLinks.map((link) => ({ ...link, id: link.url })),
    moreLabel: "Shop all",
  };
}

function MegaColumn({ column, fallbackLinks, products, showThumbnails }: MegaColumnProps) {
  const { item } = column;
  // .mega-menu-panel__heading: the body font's 500 weight in caps, an inline-block over its hairline.
  const headingClass =
    "mb-3 inline-block border-b border-border pb-2 text-xs font-medium tracking-[0.08em] uppercase";
  const { listed, moreLabel } = columnBody(column, products, fallbackLinks);
  return (
    <div className="min-w-0">
      {isPlaceholderUrl(item.url) ? (
        <p className={headingClass}>{item.title}</p>
      ) : (
        <MenuLink className={cn(headingClass, "hover:opacity-70", FOCUS_RING)} url={item.url}>
          {item.title}
        </MenuLink>
      )}
      {(listed.length > 0 || moreLabel) && (
        <ul className="flex flex-col gap-0.5">
          {listed.map((link) => (
            <li key={link.id}>
              <MenuLink className={COLUMN_LINK_CLASS} url={link.url}>
                {showThumbnails && link.image && (
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-sm bg-muted">
                    <Image
                      alt=""
                      className="object-cover"
                      fill
                      sizes="100vw"
                      src={link.image.url}
                    />
                  </span>
                )}
                {link.title}
              </MenuLink>
            </li>
          ))}
          {moreLabel && !isPlaceholderUrl(item.url) && (
            <li>
              <MenuLink className={COLUMN_MORE_CLASS} url={item.url}>
                {moreLabel}
                <ArrowRight aria-hidden="true" className="size-4" />
              </MenuLink>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

interface MegaPromoProps {
  featured: FeaturedCollection | null;
  item: MenuItem;
  labelFeatured?: boolean;
  megaMenu: MegaMenu;
}

function MegaPromo({ featured, item, labelFeatured = false, megaMenu }: MegaPromoProps) {
  const { buttonLabel, heading, image, subheading } = megaMenu;
  const hasText = Boolean(heading || subheading || buttonLabel);
  // The drawer reuses the card as Liquid's mobile panel does: a surface card, a 16:10 image, padded text.
  const drawer = labelFeatured;
  return (
    <div className="flex flex-col gap-3">
      {hasMegaPromoCard(megaMenu) && (
        <MenuLink
          className={cn(
            "group flex flex-col overflow-hidden rounded-md",
            drawer && "bg-muted",
            FOCUS_RING,
          )}
          url={megaMenu.link ?? featured?.url ?? item.url}
        >
          {image && (
            <span
              className="relative block w-full overflow-hidden rounded-sm bg-muted"
              // component-mega-menu.css: the default banner is a 16:9 frame at most 110px tall.
              style={
                drawer
                  ? { aspectRatio: "16 / 10" }
                  : {
                      aspectRatio: megaPromoAspectRatio(megaMenu),
                      maxHeight: megaMenu.imageRatio === "banner" ? 110 : undefined,
                    }
              }
            >
              <Image
                alt={hasText ? "" : image.altText}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
                fill
                sizes="100vw"
                src={image.url}
              />
            </span>
          )}
          {hasText && (
            <span className={cn("flex flex-col gap-1", drawer ? "p-4" : "pt-2")}>
              {heading && (
                <span
                  className={cn(
                    "font-heading text-xl leading-[1.25] tracking-[-0.01em]",
                    !drawer && "mt-3",
                  )}
                >
                  {heading}
                </span>
              )}
              {subheading && (
                <span className="text-sm leading-normal text-muted-foreground">{subheading}</span>
              )}
              {buttonLabel && (
                <span
                  className={cn(
                    LINK_ARROW_CLASS,
                    "mt-2 text-sm text-muted-foreground transition-colors group-hover:text-foreground group-hover:decoration-current",
                  )}
                >
                  {buttonLabel}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </span>
              )}
            </span>
          )}
        </MenuLink>
      )}
      {featured && featured.products.length > 0 && (
        <section aria-label="Featured" className="flex flex-col gap-2 border-t border-border pt-3">
          {labelFeatured && (
            <p className="text-xs font-medium tracking-[0.1em] text-muted-foreground uppercase">
              Featured
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {featured.products.map((product) => (
              <li key={product.id}>
                <MenuLink
                  className={cn("group flex min-w-0 items-center gap-3", FOCUS_RING)}
                  url={`/products/${product.handle}`}
                >
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-sm bg-muted">
                    {product.featuredImage && (
                      <Image
                        alt=""
                        className="object-cover"
                        fill
                        sizes="100vw"
                        src={product.featuredImage.url}
                      />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-1 text-sm leading-[1.3] font-medium decoration-1 underline-offset-4 group-hover:underline">
                      {product.title}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatPrice(product.price)}
                    </span>
                  </span>
                </MenuLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Cached reads throw on a Shopify outage; the panel drops the products instead of the whole header.
async function collectionProducts(handle: string, limit: number): Promise<ProductCard[]> {
  if (limit <= 0) return [];
  return pickFeaturedProducts(await collectionResultProducts(handle), limit);
}

async function columnProductsOf(handle: string): Promise<ColumnProducts> {
  return pickColumnProducts(await collectionResultProducts(handle), MEGA_COLUMN_PRODUCT_LIMIT);
}

async function collectionResultProducts(handle: string): Promise<ProductCard[]> {
  const results = await getCollectionResults({
    handle,
    locale: await getRouteCommerceLocale(),
  }).catch(() => null);
  return results?.products ?? [];
}

// The same cached read as the collections index page, so a fallback column adds no Shopify request.
async function getShopCollections() {
  return getCollectionsListing({ locale: await getRouteCommerceLocale() }).catch(() => []);
}

async function getFeaturedCollection(megaMenu: MegaMenu): Promise<FeaturedCollection | null> {
  const handle = megaMenu.featuredCollection;
  if (!handle) return null;
  const locale = await getRouteCommerceLocale();
  const [collection, products] = await Promise.all([
    getCollection({ handle, locale }).catch(() => undefined),
    collectionProducts(handle, megaMenu.featuredCount),
  ]);
  if (!collection) return null;
  return { products, title: collection.title, url: collection.path };
}
