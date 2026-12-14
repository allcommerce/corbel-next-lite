# Configuration

The storefront's settings live in one object, `shopConfig`, in `lib/config/index.ts`. Its type, with a comment on
every key, is `ShopConfig` in `lib/config/types.ts`. Server and client code read it directly, so a change takes effect
on the next build and deploy.

"Default" below is the value Corbel Lite ships with.

- [Site](#site)
- [Theme](#theme)
- [Header, footer and mobile tab bar](#header-footer-and-mobile-tab-bar)
- [Localization](#localization)
- [Collections](#collections)
- [Product page (`pdp`)](#product-page-pdp)
- [Cart](#cart)
- [Search](#search)
- [Blog](#blog)
- [Customer accounts, analytics and platform features](#customer-accounts-analytics-and-platform-features)

## Site

| Key                | Default                                                                                       | What it does                                                                                                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site.name`        | `"Corbel"`                                                                                    | Store name in titles, metadata and Schema.org data                                                                                                                                                                                           |
| `site.description` | `"Furniture and home objects in solid oak, tanned leather, and Belgian linen."`               | Default meta description                                                                                                                                                                                                                     |
| `site.url`         | `https://$VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000`                        | Canonical origin for canonicals, Open Graph, the sitemap and `/llms.txt`. Set a literal URL when you host outside Vercel.                                                                                                                    |
| `site.socialLinks` | Instagram, Pinterest, TikTok, Facebook, X, YouTube (each pointing at the network's home page) | Footer icons, in display order. Each entry is `{ platform, url }`; `platform` is one of `facebook`, `github`, `instagram`, `linkedin`, `pinterest`, `tiktok`, `x`, `youtube`. An empty list hides the row. **Replace the placeholder URLs.** |

## Theme

| Key                    | Default        | What it does                                                                                                                                                                                                           |
| ---------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theme.preset`         | `"corbel"`     | Visual preset: colors, fonts and button style. One of `bisque`, `corbel`, `neroli`, `savile`. Sets `data-preset` on `<html>` and picks the font pair in `app/fonts.ts`. See [Customization](customization.md#presets). |
| `theme.darkModeToggle` | `true`         | Light/dark switch in the header and menu drawer. Without it the page still follows the system preference.                                                                                                              |
| `theme.saleBadge`      | `"percentage"` | Product card sale badge: `"percentage"` shows the saving (`-25%`), `"text"` shows the word "Sale".                                                                                                                     |

## Header, footer and mobile tab bar

Color schemes are `scheme-1` to `scheme-6`, defined in `app/corbel-theme.css` and `app/presets.css`.

| Key                      | Default      | What it does                                                                                                 |
| ------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `header.colorScheme`     | `"scheme-1"` | Scheme of the header bar. Its dropdown and mega menu keep this scheme when a hero turns the bar transparent. |
| `footer.colorScheme`     | `"scheme-4"` | Scheme of the footer. The spacer under the footer for the mobile tab bar uses it too.                        |
| `bottomNav.isEnabled`    | `true`       | The mobile tab bar (768px and narrower): Home, Search, Cart, and Account when sign-in is on.                 |
| `bottomNav.hideOnScroll` | `true`       | Slides the tab bar away while the shopper scrolls down.                                                      |

## Localization

Corbel Lite serves one country and one language. There is no country or language switcher.

| Key                     | Default   | What it does                                                                                                    |
| ----------------------- | --------- | --------------------------------------------------------------------------------------------------------------- |
| `localization.country`  | `"US"`    | The country, sent to Shopify as `@inContext(country:)`. Prices and currency come from Shopify for this country. |
| `localization.language` | `"EN"`    | The content language, sent as `@inContext(language:)`.                                                          |
| `localization.locale`   | `"en-US"` | Formatting locale only (numbers, dates, sorting).                                                               |

**Set `localization.country` to your main country**, and make sure that country belongs to a Shopify market assigned to
the Headless storefront, or prices show in the wrong currency. `lib/i18n/index.ts` builds the single route locale
(`language-COUNTRY`) from these two keys.

## Collections

| Key                           | Default | What it does                                                                                                                                                |
| ----------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `collections.defaultSortBy`   | `{}`    | Each collection's admin sort order, which the Storefront API does not expose. Names the sort menu's own-order option ("Featured" when unlisted). See below. |
| `collections.hiddenHandles`   | `[]`    | Collections left off `/collections`, for internal ones.                                                                                                     |
| `collections.loadMoreHandles` | `[]`    | Collections that load more products as the shopper scrolls. Every other collection pages by number.                                                         |

Every collection page has drawer filters (set up in the Search & Discovery app), a sort menu, numbered pages and a grid
density toggle. Collections show 24 products a page (`PRODUCTS_PER_PAGE` in `lib/collections/index.ts`); `/collections`
shows 12 collections a page, A-Z. The Storefront API returns at most 250 products a request, so numbered pages stop at
page 10: list very large collections in `loadMoreHandles`.

### `collections.defaultSortBy`

Shopify sorts a collection by the order chosen in admin (**Products → Collections → the collection → Sort**), but the
Storefront API does not say which. Map each collection handle to its admin sort so the first sort option is labelled
correctly and the same order is not listed twice:

| Value                                            | Menu label                       |
| ------------------------------------------------ | -------------------------------- |
| `manual` (the fallback for unlisted collections) | Featured                         |
| `best-selling`                                   | Best selling                     |
| `relevance`                                      | Most relevant                    |
| `title-ascending` / `title-descending`           | Alphabetically, A-Z / Z-A        |
| `price-ascending` / `price-descending`           | Price, low to high / high to low |
| `created-ascending` / `created-descending`       | Date, old to new / new to old    |

Example: `defaultSortBy: { "new-arrivals": "created-descending", sale: "best-selling" }`. `/collections/all` opens A-Z
when no sort is picked.

## Product page (`pdp`)

One layout: media on the left (a stacked gallery with a lightbox, a carousel on phones), product info on the right.

| Key                                   | Default                        | What it does                                                                                                                                                                                                 |
| ------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pdp.buyItNow.isEnabled`              | `true`                         | "Buy it now" button beside Add to cart.                                                                                                                                                                      |
| `pdp.quantityPicker.isEnabled`        | `true`                         | Quantity stepper beside the buy buttons.                                                                                                                                                                     |
| `pdp.stockCounter.isEnabled`          | `true`                         | "Only N left" under the buy buttons. Needs the `unauthenticated_read_product_inventory` Storefront permission; without it the line stays hidden.                                                             |
| `pdp.stockCounter.threshold`          | `5`                            | Show the counter when a variant has between 1 and this many in stock.                                                                                                                                        |
| `pdp.complementaryProducts.isEnabled` | `true`                         | Shopify's complementary recommendations (set in the Search & Discovery app). Hidden when "Frequently bought together" already shows complementary products.                                                  |
| `pdp.relatedProducts.isEnabled`       | `true`                         | "You may also like": Shopify's related recommendations.                                                                                                                                                      |
| `pdp.recentlyViewed.isEnabled`        | `true`                         | "Recently viewed" row, stored in the shopper's browser.                                                                                                                                                      |
| `pdp.fbt.isEnabled`                   | `true`                         | "Frequently bought together". Products come from the `custom.fbt_products` metafield, else complementary recommendations, else (with `fallbackToRelated`) related recommendations.                           |
| `pdp.fbt.heading`                     | `"Frequently bought together"` | Section heading.                                                                                                                                                                                             |
| `pdp.fbt.productsCount`               | `3`                            | Companions shown.                                                                                                                                                                                            |
| `pdp.fbt.autoSelect`                  | `true`                         | Companions that are for sale start checked.                                                                                                                                                                  |
| `pdp.fbt.fallbackToRelated`           | `true`                         | Fall back to related recommendations when the metafield and complementary list are empty.                                                                                                                    |
| `pdp.storyHandle`                     | `"pdp-story"`                  | Handle of the `corbel_pdp_story` metaobject shown as a band below every product. `null` hides it.                                                                                                            |
| `pdp.taxesIncluded`                   | `false`                        | Mirror of **Settings → Taxes and duties → "Include sales tax in product price"**, which the Storefront API does not expose. Words the tax note under prices and in the cart. **Set it to match your store.** |

## Cart

| Key                              | Default | What it does                                                                                                                  |
| -------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `cart.freeShipping.isEnabled`    | `false` | Free shipping progress bar in the cart drawer and cart page.                                                                  |
| `cart.freeShipping.amount`       | `500`   | Threshold, in `currencyCode`. Match your free shipping rate in Shopify.                                                       |
| `cart.freeShipping.currencyCode` | `"USD"` | Currency of the threshold. A cart in another currency shows no bar.                                                           |
| `cart.giftWrap.isEnabled`        | `true`  | "Gift wrap" checkbox in the cart. It sets the cart attribute `Gift wrap: Yes`, which appears on the order; it adds no charge. |
| `cart.note.isEnabled`            | `true`  | Order note field in the cart.                                                                                                 |

## Search

| Key                   | Default                                                               | What it does                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search.isEnabled`    | `true`                                                                | Search icon and search modal in the header, and the `/search` page.                                                                                                                   |
| `search.popularTerms` | `["Sofas", "Lighting", "Ceramics", "Linens", "New arrivals", "Sale"]` | "Try searching for" chips under an empty search and a search with no results; the empty search panel shows the first four. An empty list hides them. **Replace with your own terms.** |

## Blog

| Key                        | Default | What it does                                                                                       |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `blog.tagFilter.isEnabled` | `false` | Pill row of every article tag above the blog grid. Tag pages live at `/blogs/<blog>/tagged/<tag>`. |

## Customer accounts, analytics and platform features

| Key                                   | Default            | What it does                                                                                                                                                                 |
| ------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.isEnabled`                      | `false`            | Customer sign-in and the `/account` pages. Needs three more variables; see [Customer accounts](getting-started.md#customer-accounts).                                        |
| `analytics.shopify.isEnabled`         | `true`             | Shopify analytics events.                                                                                                                                                    |
| `analytics.shopify.consent.isEnabled` | `true`             | Shopify's Customer Privacy consent handling.                                                                                                                                 |
| `analytics.shopify.consent.mode`      | `"default-banner"` | `default-banner` shows Shopify's banner and a "Cookie preferences" button in the footer; `custom-banner` and `no-banner` are Hydrogen's other modes.                         |
| `analytics.vercel.isEnabled`          | `false`            | Vercel Web Analytics.                                                                                                                                                        |
| `analytics.speedInsights.isEnabled`   | `false`            | Vercel Speed Insights.                                                                                                                                                       |
| `shopify.webmcp.isEnabled`            | `false`            | Registers Shopify's WebMCP tools in the browser.                                                                                                                             |
| `redirects.shopifyNotFound.isEnabled` | `false`            | On a missing product, collection, page or article, follow a Shopify URL redirect (**Online Store → Navigation → URL Redirects**) with a 301 instead of showing the 404 page. |
| `agent.isEnabled`                     | `false`            | Shop Agent chat drawer (Eve). Every message can cost model charges; read the [Shop Agent guide](https://vercel.shop/docs/anatomy/agent) and turn on `botid` first.           |
| `botid.isEnabled`                     | `false`            | Vercel BotID. It protects only the Shop Agent session routes.                                                                                                                |
| `botid.checkLevel`                    | `"basic"`          | `basic` or `deepAnalysis`.                                                                                                                                                   |
