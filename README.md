# Corbel Lite

Corbel Lite is a free headless Shopify storefront for Next.js, built on [Vercel Shop](https://github.com/vercel/shop). It is the free edition of Corbel for Next.js by PapaThemes: a calm, editorial store design for furniture, home and lifestyle brands, ready to deploy to Vercel with your own Shopify store.

It includes:

- **Home page** built from sections: hero slideshow, collection grid, editorial collage, featured collection, image with text, shoppable hotspot image, trust strip, journal posts and rich text. It works out of the box with built-in defaults and reads a `corbel_page` metaobject when your store has one.
- **Collection pages** with filters, sorting, paging and a grid density toggle.
- **Product page** with a stacked gallery, lightbox and phone carousel, colour swatches, Buy it now, stock counter, frequently bought together, related, complementary and recently viewed products.
- **Cart drawer** and cart page with cart note, gift wrap and a free shipping bar.
- **Search** with predictive results, filters and sorting.
- **Journal**: blog list and article pages.
- Basic Shopify pages, policies, sitemap, `/llms.txt`, Markdown views and Schema.org data.
- Light and dark mode, Shopify analytics and cookie consent.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/allcommerce/corbel-next-lite&env=NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN,NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN,NEXT_PUBLIC_SHOPIFY_SHOP_ID)

The button clones this repository into your Git account, creates a Vercel project and asks for the three Shopify values below. Get them from your Shopify admin first: see [Deploy in 5 minutes](docs/deploy-in-5-minutes.md).

## Environment variables

Only the first three are required. Copy `.env.example` to `.env.local` for local development; on Vercel, set them in **Project Settings → Environment Variables**.

| Variable                                                                                                                  | Required | Purpose                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN`                                                                                        | Yes      | Your store's `your-store.myshopify.com` domain.                                                                                                                     |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN`                                                                             | Yes      | Public Storefront API token from the Headless channel.                                                                                                              |
| `NEXT_PUBLIC_SHOPIFY_SHOP_ID`                                                                                             | Yes      | Numeric shop ID, used by Shopify analytics and consent.                                                                                                             |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ID`                                                                                       | No       | Headless storefront ID, which attributes analytics to the storefront.                                                                                               |
| `SHOPIFY_WEBHOOK_SECRET`                                                                                                  | No       | Verifies Shopify webhooks that refresh cached products and collections.                                                                                             |
| `SHOPIFY_MAIN_MENU_HANDLE`                                                                                                | No       | Shopify menu for the header navigation. Default `main-menu`.                                                                                                        |
| `SHOPIFY_FOOTER_MENU_HANDLE`                                                                                              | No       | Shopify menu for the footer columns. Default `footer`.                                                                                                              |
| `SHOPIFY_FOOTER_SETTINGS_HANDLE`                                                                                          | No       | `corbel_footer` metaobject entry with the footer copy. Default `footer`.                                                                                            |
| `REVALIDATE_SECRET`                                                                                                       | No       | Bearer token for `POST /api/revalidate`, to refresh pages, policies and menus.                                                                                      |
| `SHOPIFY_ADMIN_ACCESS_TOKEN`                                                                                              | No       | Admin API token (`read_customers`, `write_customers`) that turns on newsletter sign-up. `SHOPIFY_ADMIN_CLIENT_ID` and `SHOPIFY_ADMIN_CLIENT_SECRET` can replace it. |
| `SHOPIFY_API_VERSION`                                                                                                     | No       | Overrides the Storefront API version.                                                                                                                               |
| `DEBUG_SHOPIFY`                                                                                                           | No       | `1` logs Shopify API timings.                                                                                                                                       |
| `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_ID`, `SHOPIFY_CUSTOMER_ACCOUNT_API_CLIENT_SECRET`, `CUSTOMER_ACCOUNT_SESSION_SECRET` | No       | Only when you turn on customer accounts (`auth.isEnabled`, off by default).                                                                                         |
| `AI_GATEWAY_API_KEY`, `UCP_AGENT_PROFILE_URL`                                                                             | No       | Only when you turn on the Shop Agent (`agent.isEnabled`, off by default).                                                                                           |

`.env.example` has a comment for each one.

## Local development

Requirements: Node.js 26 and pnpm 12.

```sh
pnpm install
cp .env.example .env.local   # then fill in the three Shopify values
pnpm dev                     # http://localhost:3000
```

Other scripts: `pnpm build`, `pnpm start`, `pnpm test`, `pnpm lint`, `pnpm typecheck`.

Store settings such as the store name, colour schemes, the product page options and the cart extras live in [`lib/config/index.ts`](lib/config/index.ts). The guides in [`docs/`](docs/README.md) cover setup, configuration, customization and troubleshooting.

## Corbel Pro

[Corbel for Next.js](https://papathemes.com/corbel-nextjs-shopify-theme/) adds:

- More collection templates and promo tiles inside the product grid.
- More product page layouts and gallery modes, set per product, with hover zoom.
- Subscriptions and selling plans, pre-orders, bundles, a gift card page, a sticky add-to-cart bar, quick view and quick add, size guides, store pickup and cart upsell.
- Shopify Markets: country and language switching.
- Ready-made pages: lookbook, about, FAQ, contact form, stores, events, press and trade, with more home sections such as testimonials, countdown, video, before and after, and comparison tables.
- Scripts that set up the metaobjects, content and demo catalog in your store.

## License

Corbel Lite is free to use and modify for your own store, or for one client's store. You may not resell, redistribute or republish it, or a derivative of it, as a theme or template. See [LICENSE](LICENSE).

Corbel Lite is built on Vercel Shop, whose code is used under the MIT license: see [LICENSE-VERCEL-SHOP](LICENSE-VERCEL-SHOP).

Copyright (c) 2026 PapaThemes.
