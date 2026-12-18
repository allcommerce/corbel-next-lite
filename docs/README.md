# Corbel Lite documentation

Corbel Lite is a free headless Shopify storefront for Next.js, built on [Vercel Shop](https://vercel.shop). Shopify
keeps the catalog, cart, checkout and customer accounts; this app renders the storefront. Every setting, file path and
default in these guides comes from the code in this repository.

| Guide                                         | Read it when you want to                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Deploy in 5 minutes](deploy-in-5-minutes.md) | Go from this repository to a live Vercel deployment with three variables           |
| [Getting started](getting-started.md)         | Install, connect Shopify, run locally, deploy, connect webhooks, customer accounts |
| [Configuration](configuration.md)             | Change any `shopConfig` setting in `lib/config/index.ts`                           |
| [Shopify content](shopify-content.md)         | Fill the menus, pages, blog and optional metaobjects the storefront reads          |
| [Customization](customization.md)             | Change colors, fonts and presets, add a section, find files, run the tests         |
| [Troubleshooting](troubleshooting.md)         | Fix a failed build, a page that does not update or a missing feature               |

Need more collection templates, other product page layouts, subscriptions, a contact form or markets and language
switching? [Corbel Pro](https://papathemes.com/corbel-nextjs-shopify-theme/?utm_source=github&utm_medium=readme&utm_campaign=corbel-lite) adds them. The free edition also has
[its own page](https://papathemes.com/corbel-lite-free-nextjs-shopify-theme/?utm_source=github&utm_medium=readme&utm_campaign=corbel-lite) on papathemes.com.

## Where settings live

| What                                       | Where                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| Secrets and store credentials              | Environment variables (`.env.local` locally, Vercel project settings in production)   |
| Storefront behavior: features and defaults | `shopConfig` in `lib/config/index.ts`; a change needs a new build and deploy          |
| Content: menus, pages, blog, home sections | Shopify admin; a change shows once the cache refreshes (webhook or `/api/revalidate`) |
