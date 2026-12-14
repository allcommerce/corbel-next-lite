# Troubleshooting

Problems you are likely to meet, with their cause in the code and the fix. For more detail on any Shopify API call, set
`DEBUG_SHOPIFY=1` and read the server log: every operation is logged with its timing, and partial GraphQL errors are
logged as "Storefront API returned partial errors" with the operation name.

- [Build and startup](#build-and-startup)
- [Content does not update](#content-does-not-update)
- [Something is missing on the page](#something-is-missing-on-the-page)
- [Collections and products look wrong](#collections-and-products-look-wrong)
- [Prices and URLs](#prices-and-urls)
- [Customer accounts](#customer-accounts)

## Build and startup

**`Missing required Shopify environment variables: …. See .env.example.`**
`lib/config/server.ts` checks `NEXT_PUBLIC_SHOPIFY_SHOP_ID`, `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN` and
`NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` on `next dev`, `next build` and `next start`. Set them in `.env.local` locally, or in
the Vercel project's environment variables (for every environment you deploy: Production, Preview).

**`Enabled auth requires: CUSTOMER_ACCOUNT_SESSION_SECRET, …`**
You set `auth.isEnabled` to `true`. Either set the three customer account variables
([Getting started](getting-started.md#customer-accounts)) or set it back to `false` in `lib/config/index.ts`.

**Every page fails with a Storefront API error (401/403, "access denied")**
The token is not a **public** Storefront API token, or it belongs to another store. Use the Headless storefront's
public access token, not its private token or an Admin API (`shpat_…`) token, and check that
`NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` is the matching `.myshopify.com` domain.

**`pnpm install` or the build uses the wrong Node.js**
The storefront needs Node 26 (`engines.node`) and pnpm 12 (`packageManager`). Locally, use the version in `.nvmrc`; on
Vercel, set the Node.js version in project settings.

**An image from outside Shopify does not load**
`next.config.ts` allows remote images from `cdn.shopify.com` only. Upload media to Shopify (**Content → Files**), or add
the host to `images.remotePatterns`.

## Content does not update

The storefront caches Shopify data until something invalidates it (`cacheLife("max")` with cache tags).

**Product, collection or section edits never appear**
Webhooks are not connected. Check that:

1. `SHOPIFY_WEBHOOK_SECRET` is set in the deployment. Without it, `POST /api/webhooks/shopify` answers 404.
2. Shopify has webhooks for the `products/*`, `collections/*` and `metaobjects/*` topics pointing at
   `https://<your-domain>/api/webhooks/shopify`, in JSON format.
3. The secret matches. A 401 with "Invalid Shopify webhook signature" in the log means it does not. Webhooks created in
   **Settings → Notifications → Webhooks** are signed with the secret shown on that page; webhooks an app creates are
   signed with the app's client secret.

Shopify's webhook delivery log shows failed deliveries.

**Menu, page, policy, blog or article edits do not appear**
Shopify sends no webhook for these. Set `REVALIDATE_SECRET` and call `/api/revalidate` with the right tags (for example
`tag=menus`, `tag=pages`, `tag=policies`, `tag=blogs&tag=articles`). See
[Getting started](getting-started.md#content-without-a-webhook-apirevalidate). `/api/revalidate` answers 404 while
`REVALIDATE_SECRET` is unset.

**A Search & Discovery change (filters, pinned recommendations) does not show**
Filtered and searched results are fetched live, so filter changes show at once. Product pages cache their
recommendations: refresh with `tag=recommendations-<handle>` or by saving the product.

**The shop logo or name did not change**
Refresh with `tag=brand`.

## Something is missing on the page

| Symptom                                                | Cause                                                                                                                                                          | Fix                                                                                                                    |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Header or footer menu is empty                         | No menu with the handle `main-menu` / `footer`, the Storefront token lacks navigation access, or the menu is cached                                            | Create the menus ([Shopify content](shopify-content.md#menus)); check the token's permissions                          |
| Mega menu does not open                                | No `corbel_mega_menu` entry whose `trigger` equals the `main-menu` item's title                                                                                | Match the `trigger` text to the item title (case and outer spaces are ignored)                                         |
| Home page shows the "Designed for living" placeholder  | No `corbel_page` entry with handle `home`; the page falls back to `lib/sections/defaults.ts`                                                                   | Create it, or edit the defaults ([Shopify content](shopify-content.md#home-page-sections))                             |
| Home page shows the placeholder after creating entries | The entry is a draft, the definition lacks Storefront access, or the token lacks `unauthenticated_read_metaobjects`                                            | Publish the entries; turn on Storefronts access and the permission                                                     |
| A section entry does not render                        | Its type is not one the code knows (unknown types are skipped), it is not in the `home` page's `sections` list, or it would render empty (no slides, no image) | Use a type from [Shopify content](shopify-content.md#home-page-sections); add it to the page                           |
| Announcement bar missing                               | No `corbel_announcement_bar` entry with handle `announcement-bar`, or its `messages` list is empty                                                             | Create it with at least one message                                                                                    |
| Newsletter form, popup and blog sign-up missing        | No Admin API credential                                                                                                                                        | Set `SHOPIFY_ADMIN_ACCESS_TOKEN` (or the client ID and secret) with `read_customers` and `write_customers`             |
| Newsletter popup never shows (credential set)          | The `newsletter-popup` entry is missing or `enabled` is false, or the shopper dismissed it (`dismiss_days`)                                                    | Enable the entry; test in a private window                                                                             |
| "Only N left" never shows                              | `pdp.stockCounter` is off, no variant has 1 to `threshold` in stock, or the token lacks `unauthenticated_read_product_inventory` (the read fails silently)     | Turn on the inventory permission; check the threshold                                                                  |
| Product page story band missing                        | No `corbel_pdp_story` entry with the handle in `pdp.storyHandle` (`pdp-story`), or it has no heading, text or image                                            | Create it, or set `pdp.storyHandle` to `null` to stop looking                                                          |
| "Frequently bought together" is empty                  | No `custom.fbt_products`, no complementary products, and (with `fallbackToRelated`) no related products                                                        | Fill `custom.fbt_products` or pin recommendations in the Search & Discovery app                                        |
| No filters on collections or search                    | No filters set in the Search & Discovery app                                                                                                                   | Add filters in **Apps → Search & Discovery → Filters**                                                                 |
| Cookie preferences link missing in the footer          | Consent mode is not `default-banner`                                                                                                                           | See `analytics.shopify.consent` in [Configuration](configuration.md#customer-accounts-analytics-and-platform-features) |
| A product or collection 404s although it exists        | It is not published to the Headless storefront's sales channel                                                                                                 | Publish it to that channel                                                                                             |
| `/account` returns 404 and there is no account icon    | Customer accounts are off by default (`auth.isEnabled: false`)                                                                                                 | [Turn them on](getting-started.md#customer-accounts)                                                                   |

## Collections and products look wrong

**The sort menu's first option is "Featured" though the collection sorts by best selling (or the reverse)**
The Storefront API does not expose a collection's admin sort. Mirror it in `collections.defaultSortBy`; unlisted
collections are treated as `manual` ("Featured"). See [Configuration](configuration.md#collectionsdefaultsortby).

**Numbered pages stop at page 10**
The Storefront API returns at most 250 products a request, so 24-per-page browsing reaches 10 pages. Use
`collections.loadMoreHandles` for very large collections, or split them.

**A collection is missing from `/collections`**
Check `collections.hiddenHandles` and that the collection is published to the Headless storefront's channel.

**The tax note under prices is wrong**
`pdp.taxesIncluded` must mirror **Settings → Taxes and duties → "Include sales tax in product price"**; the Storefront
API does not expose that setting.

## Prices and URLs

**Prices show in the wrong currency**
The storefront serves one country, `localization.country` (`"US"` by default). Set it to your main country, and make
sure that country belongs to a Shopify market assigned to the Headless storefront.

**Canonical URLs, the sitemap or `/llms.txt` point at `localhost`**
`site.url` falls back to `http://localhost:3000` outside Vercel. Set it to your domain in `lib/config/index.ts`.

## Customer accounts

**Sign-in ends on `/account/sign-in-failed`, or Shopify reports a redirect URI mismatch**
In the Headless storefront's **Customer Account API** settings, the callback URI must be exactly
`https://<your-domain>/account/authorize`, the JavaScript origin `https://<your-domain>`, and the logout URI
`https://<your-domain>/`. Register each domain you sign in from (production, previews, a tunnel).

**Signed-in customers get signed out on every deploy**
`CUSTOMER_ACCOUNT_SESSION_SECRET` changed. Keep it stable across deployments.
