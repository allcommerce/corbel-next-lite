# Getting started

This guide takes you from a fresh checkout to a deployed storefront connected to your Shopify store.

1. [Prerequisites](#prerequisites)
2. [Create a Storefront API token](#create-a-storefront-api-token)
3. [Environment variables](#environment-variables)
4. [Run locally](#run-locally)
5. [Deploy to Vercel](#deploy-to-vercel)
6. [Connect Shopify webhooks (cache revalidation)](#connect-shopify-webhooks-cache-revalidation)
7. [Customer accounts](#customer-accounts)
8. [Next steps](#next-steps)

## Prerequisites

| Tool            | Version                                      | Source                                               |
| --------------- | -------------------------------------------- | ---------------------------------------------------- |
| Node.js         | 26                                           | `package.json` `engines.node: "26"`, `.nvmrc` (`26`) |
| pnpm            | 12 (pinned to 12.18.0)                       | `package.json` `packageManager: "pnpm@12.18.0"`      |
| A Shopify store | Any plan with the **Headless** sales channel | Storefront API (and Customer Account API if used)    |

`package.json` also sets `devEngines.runtime` to Node `26.x` with `onFail: "download"`, so pnpm fetches Node 26 when
your machine has another version.

```sh
pnpm install
```

## Create a Storefront API token

The storefront sends a **public** Storefront API token in the `X-Shopify-Storefront-Access-Token` header. A private
Headless token or an Admin API token does not work here.

1. In Shopify admin, go to **Settings → Apps and sales channels**, open **Headless** (install it from the Shopify App
   Store if it is not listed), and click **Create storefront**.
2. On the storefront's page, under **Storefront API**, copy the **Public access token**. This is
   `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN`.
3. Next to **Storefront API permissions**, click **Edit** and turn on the permissions below. The simplest setup is to
   turn on every _unauthenticated_ permission.
4. Note the store's numeric ID for `NEXT_PUBLIC_SHOPIFY_SHOP_ID`. It is the number in the customer accounts URL,
   `https://shopify.com/<shop-id>/account` (or the number in `gid://shopify/Shop/<shop-id>`).
5. Publish your products and collections to the Headless storefront's sales channel, or the Storefront API cannot see
   them.

### Storefront API permissions

| Permission (scope)                                                  | What breaks without it                                                                                           |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `unauthenticated_read_product_listings`                             | Products, collections, search, recommendations: the whole catalog                                                |
| `unauthenticated_read_product_tags`                                 | Product `tags` read by the product queries                                                                       |
| `unauthenticated_read_product_inventory`                            | The "Only N left" stock counter (`pdp.stockCounter`) silently stays hidden                                       |
| `unauthenticated_read_metaobjects`                                  | Home page sections, announcement bar, footer settings, mega menus, newsletter popup, age verifier, product story |
| `unauthenticated_read_content`                                      | Pages, blogs, articles                                                                                           |
| `unauthenticated_read_online_store_navigation`                      | Menus (`main-menu`, `footer`); without it the header and footer menus are empty                                  |
| `unauthenticated_read_bundles`                                      | Product queries read whether a variant is a bundle that needs its items picked; Add to cart stays off for those  |
| `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts` | Cart and checkout                                                                                                |

Metaobjects also need **Storefront access** on their definition; see [Shopify content](shopify-content.md).

## Environment variables

```sh
cp .env.example .env.local
```

`lib/config/server.ts` checks the required variables when `next dev`, `next build` or `next start` runs and stops with
an error that names the missing ones. Never commit `.env.local`.

### Required

| Variable                                      | Value                                                                       |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN`            | The store's `.myshopify.com` domain, for example `your-store.myshopify.com` |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN` | The Headless storefront's public access token                               |
| `NEXT_PUBLIC_SHOPIFY_SHOP_ID`                 | The numeric shop ID, for example `123456789`                                |

### Required only if you turn customer accounts on

Customer accounts are off (`auth.isEnabled: false`). When you set it to `true`, these three become required; see
[Customer accounts](#customer-accounts).

| Variable                                     | Value                                                                                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CUSTOMER_ACCOUNT_SESSION_SECRET`            | A long random string you generate (for example `openssl rand -base64 32`). It signs the session cookie. It is **not** the Shopify client secret. |
| `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_ID`     | Customer Account API client ID (format `shp_…`)                                                                                                  |
| `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_SECRET` | Customer Account API client secret                                                                                                               |

### Optional

| Variable                                                 | Turns on                         | Notes                                                                                                                                                                                                                      |
| -------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SHOPIFY_WEBHOOK_SECRET`                                 | `POST /api/webhooks/shopify`     | Without it the route answers 404. See [webhooks](#connect-shopify-webhooks-cache-revalidation).                                                                                                                            |
| `REVALIDATE_SECRET`                                      | `POST /api/revalidate`           | Refreshes cached content Shopify sends no webhook for (pages, policies, menus, blogs). Without it the route answers 404.                                                                                                   |
| `SHOPIFY_ADMIN_ACCESS_TOKEN`                             | Newsletter sign-up               | Admin API token with `read_customers` and `write_customers`. Without an Admin credential, the footer newsletter, the blog's newsletter block and the newsletter popup are hidden.                                          |
| `SHOPIFY_ADMIN_CLIENT_ID`, `SHOPIFY_ADMIN_CLIENT_SECRET` | Newsletter sign-up (alternative) | A Dev Dashboard app in the store's organization with `read_customers` and `write_customers`, installed on the store; the storefront exchanges them for a 24-hour Admin token. Use instead of `SHOPIFY_ADMIN_ACCESS_TOKEN`. |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ID`                      | Shopify analytics attribution    | Passed as `storefrontId` to Shopify analytics.                                                                                                                                                                             |
| `SHOPIFY_API_VERSION`                                    | API version override             | Defaults to the version Hydrogen targets for the Storefront API.                                                                                                                                                           |
| `DEBUG_SHOPIFY`                                          | Debug logging                    | `1` or `true` logs each Shopify API operation with its timing.                                                                                                                                                             |
| `AI_GATEWAY_API_KEY`                                     | Shop Agent outside Vercel        | Only when `agent.isEnabled` is `true` and you run without Vercel OIDC (local development without `vercel env pull`).                                                                                                       |
| `UCP_AGENT_PROFILE_URL`                                  | Shop Agent                       | Overrides the public agent profile URL.                                                                                                                                                                                    |

Set by the platform, not by you: `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL` (Vercel), `EVE_DEV` (`eve dev`),
`V0_CALLBACK_URL` (v0; turns off image optimization).

### Store name and URL

The store name, description and canonical URL are not environment variables. Set `site.name` and `site.description` in
`lib/config/index.ts`. `site.url` is `https://$VERCEL_PROJECT_PRODUCTION_URL` on Vercel and `http://localhost:3000`
everywhere else; on another host, replace it with your domain. See [Configuration](configuration.md#site).

## Run locally

```sh
pnpm dev
```

The storefront runs at <http://localhost:3000>. For local HTTPS (needed for some cookie and customer account flows),
install [Portless](https://portless.sh) globally with `pnpm add -g portless` and run `pnpm dev:portless`.

| Command          | Does                                                             |
| ---------------- | ---------------------------------------------------------------- |
| `pnpm build`     | Production build (`next build`); needs the required variables    |
| `pnpm start`     | Serves the production build                                      |
| `pnpm lint`      | `oxlint` plus a format check                                     |
| `pnpm format`    | Formats with `oxfmt`                                             |
| `pnpm typecheck` | `next typegen` then `tsc --noEmit`; needs no Shopify credentials |
| `pnpm test`      | Vitest unit tests in `tests/unit/`                               |

A fresh store shows the home page from built-in defaults (`lib/sections/defaults.ts`) until it has a `corbel_page`
entry with the handle `home`; see [Shopify content](shopify-content.md).

## Deploy to Vercel

1. Push the repository to your Git provider (or use the **Deploy with Vercel** button in the [README](../README.md)).
2. In Vercel, click **Add New → Project** and import the repository. The framework preset is Next.js; keep the default
   build command (`pnpm build`).
3. Under **Environment Variables**, add the three required variables, plus any optional ones you use.
4. Deploy. `VERCEL_PROJECT_PRODUCTION_URL` gives `site.url` its value, so canonicals, the sitemap and `/llms.txt` use
   the production domain.
5. Check that Vercel builds with Node.js 26 (`engines.node` in `package.json`). If the build log shows another
   version, set it under **Project Settings → Build and Deployment → Node.js Version**.

After the first deploy, connect the webhooks below so catalog edits appear without a redeploy.

## Connect Shopify webhooks (cache revalidation)

The storefront caches Shopify data with `cacheLife("max")` and cache tags, so most pages stay cached until something
invalidates them. `app/api/webhooks/shopify/route.ts` does that when Shopify sends a webhook.

1. Set `SHOPIFY_WEBHOOK_SECRET` in Vercel and redeploy. Without it the route answers 404.
2. In Shopify admin, go to **Settings → Notifications → Webhooks** and click **Create webhook** for each topic below:
   format **JSON**, URL `https://<your-domain>/api/webhooks/shopify`, the latest API version.
3. Copy the signing secret shown on that page ("Your webhooks will be signed with …") into `SHOPIFY_WEBHOOK_SECRET`.

The route checks the `X-Shopify-Hmac-SHA256` header against `SHOPIFY_WEBHOOK_SECRET` and answers 401 on a mismatch.
Webhooks that an **app** creates through the Admin API are signed with that app's client secret instead.

| Topic                                                            | Cache tags invalidated                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `products/create`, `products/delete`                             | `products-index`, `product-<handle>`, `recommendations-<handle>`, `product-<id>` |
| `products/update`                                                | `product-<handle>`, `recommendations-<handle>`, `product-<id>`                   |
| `collections/create`, `collections/delete`                       | `menus`, `collections-index`, `collection-<handle>`, `collection-<id>`           |
| `collections/update`                                             | `menus`, `collection-<handle>`, `collection-<id>`                                |
| `metaobjects/create`, `metaobjects/update`, `metaobjects/delete` | `metaobjects`, `metaobject-<handle>`                                             |

Any other topic is accepted and ignored. The metaobject topics refresh every section, the announcement bar, footer
settings, mega menus and the product page story. Whether the admin's **Create webhook** list offers metaobject events
depends on your Shopify admin; if it does not, create the webhooks through an app using the Admin API.

### Content without a webhook: `/api/revalidate`

Shopify sends no webhook for pages, policies, menus, blogs and articles, Search & Discovery edits, or shop settings. To
refresh them, set `REVALIDATE_SECRET` and call:

```sh
curl -X POST "https://<your-domain>/api/revalidate?tag=menus&tag=pages" \
  -H "Authorization: Bearer $REVALIDATE_SECRET"
```

Pass 1 to 20 `tag` parameters. The route answers `{"revalidated":[…]}`, 401 for a wrong secret, 400 for no tags, and
404 when `REVALIDATE_SECRET` is unset.

| Tag                                                              | Refreshes                                 |
| ---------------------------------------------------------------- | ----------------------------------------- |
| `menus`                                                          | Header and footer menus                   |
| `pages`, `page-<handle>`                                         | Shopify pages                             |
| `policies`                                                       | Shop policies                             |
| `blogs`, `articles`, `blog-<handle>`, `article-<blog>-<article>` | Journal and articles                      |
| `metaobjects`, `metaobject-<handle>`                             | Sections and site-wide settings           |
| `collections`, `collections-index`, `collection-<handle>`        | Collections and `/collections`            |
| `products`, `products-index`, `product-<handle>`                 | Products                                  |
| `brand`                                                          | Shop name and logo (**Settings → Brand**) |

Some data refreshes on its own: localization, payment settings and footer settings use `cacheLife("days")`, and stock
uses `cacheLife("minutes")`. Filtered, sorted, searched and "load more" results are never cached.

## Customer accounts

Sign-in uses Shopify's Customer Account API through Hydrogen. It is **off** by default (`auth.isEnabled: false` in
`lib/config/index.ts`): no account icon, and `/account` pages return 404.

### Turn it on

1. Set `auth: { isEnabled: true }` in `lib/config/index.ts`.
2. In Shopify admin, open **Settings → Apps and sales channels → Headless → your storefront → Customer Account API**.
3. Set the client type to **Confidential** and copy the **Client ID** and **Client secret** into
   `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_ID` and `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_SECRET`.
4. Under **Application setup**, add:
   - **Callback URI**: `https://<your-domain>/account/authorize`
   - **JavaScript origin**: `https://<your-domain>`
   - **Logout URI**: `https://<your-domain>/` (sign-out returns to `/`)
5. Generate `CUSTOMER_ACCOUNT_SESSION_SECRET` yourself and set it, then redeploy.

The routes are Hydrogen's: `/account/login`, `/account/authorize`, `/account/logout`, `/account/refresh`. A failed
sign-in lands on `/account/sign-in-failed`; a successful one on `/account`. Account pages live in
`app/[locale]/account/` (orders, order detail, addresses, profile). With sign-in on, the account icon appears in the
header, the menu drawer and the mobile tab bar.

Shopify's Customer Account API wants HTTPS URLs it can reach. To sign in during local development, use a Vercel
preview URL or a tunnel and register that origin too; `pnpm dev:portless` gives local HTTPS.

## Next steps

- [Shopify content](shopify-content.md): menus, pages, blog and the optional home page metaobjects.
- [Configuration](configuration.md): store name, color scheme, product page and cart options.
- [Troubleshooting](troubleshooting.md) if something does not show up.
