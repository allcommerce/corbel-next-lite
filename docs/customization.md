# Customization

This guide is for developers changing how Corbel Lite looks or behaves. Read the repository's
[AGENTS.md](../AGENTS.md) first: it sets the architecture (Shopify owns commerce, Next.js owns the app), the boundary
rules and the code style. This guide points to where things live and summarizes the conventions you meet most.

- [Styling: tokens, presets, color schemes, fonts](#styling-tokens-presets-color-schemes-fonts)
- [Project map](#project-map)
- [Home page sections](#home-page-sections)
- [Add a section](#add-a-section)
- [Conventions](#conventions)
- [Testing and checks](#testing-and-checks)

## Styling: tokens, presets, color schemes, fonts

The storefront uses Tailwind CSS 4. Style with utility classes; CSS files hold only tokens, resets, keyframes and shared
utilities.

| File                      | Holds                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/globals.css`         | Entry point. Imports Tailwind, `corbel-theme.css` and `presets.css`; maps CSS variables to Tailwind colors (`@theme inline`); default light tokens on `:root` (`--background`, `--foreground`, `--primary`, `--border`, `--radius`, …) |
| `app/corbel-theme.css`    | Corbel-only tokens (`--brand`, `--button`, `--surface`, `--stone`, `--gutter`, `--container-page: 90rem`, `--font-heading`), the Corbel preset's six light color schemes, dark-mode base tokens, and shared utilities                  |
| `app/presets.css`         | Color schemes and type/button tokens for the Bisque, Neroli and Savile presets, and the dark schemes of all four presets                                                                                                               |
| `app/fonts.ts`            | `next/font/google` faces and the heading/body pair per preset (`PRESET_FONT_CLASSES`)                                                                                                                                                  |
| `lib/color-mode/index.ts` | Light/dark mode: browser theme colors per preset, the `corbel-color-mode` cookie and storage key                                                                                                                                       |

### Presets

`theme.preset` in `lib/config/index.ts` picks one of four looks. It sets `<html data-preset="…">` and the font classes
on `<body>` (`app/[locale]/layout.tsx`).

| Preset             | Heading font     | Body font     |
| ------------------ | ---------------- | ------------- |
| `corbel` (default) | Cormorant        | DM Sans       |
| `bisque`           | Playfair Display | Source Sans 3 |
| `neroli`           | Lora             | DM Sans       |
| `savile`           | DM Serif Display | Manrope       |

Only the Corbel faces preload (`next/font` options must be literals); the others load with metric-matched fallbacks.

### Color schemes

Sections, the header (`header.colorScheme`) and the footer (`footer.colorScheme`) each take a scheme from `scheme-1` to
`scheme-6`. An element with `data-scheme="scheme-N"` sets that scheme's variables (`--background`, `--foreground`,
`--muted`, `--border`, `--brand`, `--primary`, …) and its subtree inherits them. Tailwind classes such as
`bg-background` and `text-foreground` then follow the scheme.

To change the Corbel preset's colors, edit the `[data-scheme="scheme-N"]` blocks in `app/corbel-theme.css` (and the
matching `:root` values in `app/globals.css`, which act as `scheme-1` outside any section). For the other presets, edit
`app/presets.css`.

Dark mode is driven by the toggle (`<html data-theme="dark">`), not by `prefers-color-scheme` alone: the toggle's saved
choice wins, and without one the page follows the system. Use the `theme-dark:` variant for dark-only styles.

### Fonts

To change a preset's fonts, swap the `next/font/google` imports in `app/fonts.ts`. Keep the variable names
`--font-corbel-heading` and `--font-corbel-body`: `--font-heading` and `--font-sans` read them.

### Logo

The header logo is the shop's brand logo from **Settings → Brand** in Shopify (`lib/brand/server.ts`). Without a logo,
the header shows `site.name` from `lib/config/index.ts` as a text wordmark.

## Project map

### Routes (`app/`)

Storefront pages live under `app/[locale]/`. `proxy.ts` rewrites clean public URLs to these routes, so `[locale]` never
shows in the address bar.

| URL                                                                      | File                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `/`                                                                      | `app/[locale]/page.tsx` (sections from the `home` `corbel_page`)   |
| `/collections`, `/collections/all`, `/collections/<handle>`              | `app/[locale]/collections/`                                        |
| `/products/<handle>`                                                     | `app/[locale]/products/[handle]/page.tsx`                          |
| `/search`                                                                | `app/[locale]/search/page.tsx`                                     |
| `/cart`                                                                  | `app/[locale]/cart/page.tsx`                                       |
| `/pages/<handle>`                                                        | `app/[locale]/pages/[handle]/page.tsx` (page title and body)       |
| `/blogs/<blog>`, `/blogs/<blog>/<article>`, `/blogs/<blog>/tagged/<tag>` | `app/[locale]/blogs/[blogHandle]/…`                                |
| `/policies/<handle>`                                                     | `app/[locale]/policies/[handle]/page.tsx`                          |
| `/account/…`                                                             | `app/[locale]/account/` (only when `auth.isEnabled` is `true`)     |
| 404                                                                      | `app/[locale]/not-found.tsx`, `app/[locale]/[...missing]/page.tsx` |
| Root layout (header, footer, announcement bar, analytics)                | `app/[locale]/layout.tsx`                                          |

Outside `[locale]`: `app/api/webhooks/shopify` and `app/api/revalidate` (cache), `app/api/agent` and `app/agent` (Shop
Agent), `app/md`, `app/llms.txt`, `app/sitemap*`, `app/robots.ts` (answer engines and SEO).

### Components (`components/`)

| Folder                                                                         | Holds                                                                                                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `ui/`                                                                          | Primitives with primitive props only: `button`, `container`, `page`, `sections`, `link`, `sheet`, `dialog`, `accordion`, `select`, … |
| `sections/`                                                                    | One component per home section type, plus `render-sections.tsx` (the type → component map) and `section-frame.tsx`                   |
| `nav/`                                                                         | Header: desktop menu, mega panel, mobile menu, bottom tab bar, search modal, cart and account icons, color-mode toggle               |
| `footer/`, `announcement-bar/`, `newsletter/`, `age-verifier/`                 | Site-wide chrome                                                                                                                     |
| `collections/`                                                                 | Collection page, filters, sort, toolbar, grid density toggle, pagination, infinite grid                                              |
| `product-detail/`                                                              | Product page: media and lightbox, info, buy buttons, option pickers, tabs, FBT, stock notice, story band, trust badges, share        |
| `product-card/`, `product/`                                                    | Product cards and product rails such as "You may also like"                                                                          |
| `cart/`                                                                        | Cart drawer and page, line items, summary, gift wrap and note                                                                        |
| `blog/`, `content/`                                                            | Blog index and articles, rich text pages                                                                                             |
| `account/`                                                                     | Customer account pages                                                                                                               |
| `search/`, `schema/`, `analytics/`, `agent/`, `media/`, `error/`, `not-found/` | Search, Schema.org data, analytics, Shop Agent, media players, error states                                                          |

### Data (`lib/`)

`lib/` is organized by domain, then by execution context: `index.ts` (universal), `server.ts` (server only, cached
`get*` wrappers), `client.ts`, `action.ts` (Server Actions), `request.ts` (used by `proxy.ts` and route handlers),
`types.ts`. Shopify access lives in `lib/shopify/`: GraphQL fragments in `fragments/`, uncached `fetch*` operations in
`operations/`, and pure transforms from Shopify responses to domain types in `transforms/`.

## Home page sections

The home page renders the sections listed on the `corbel_page` metaobject with handle `home`. Without that entry it
renders the built-in defaults in `lib/sections/defaults.ts` (a hero with two slides). Edit that file to change the
fallback, or create the metaobjects in Shopify admin; see [Shopify content](shopify-content.md#home-page-sections).

Section types: `hero`, `collection-grid`, `editorial-collage`, `featured-collection`, `image-with-text`, `hotspot`,
`trust-strip`, `blog-posts`, `rich-text`. A section type the code does not know is skipped.

## Add a section

A section is a Shopify metaobject type, a domain type, a transform and a component. The build fails until every piece
is in place (`SECTION_COMPONENTS` is typed against the `PageSection` union).

1. **Definition**: in Shopify admin (**Settings → Custom data → Metaobjects**), create the definition with
   **Storefronts** access on, and add it to the accepted types of the `sections` field on `corbel_page`.
2. **Type**: add the section's interface (with a unique `type` string) to the `PageSection` union in
   `lib/sections/types.ts`.
3. **Transform**: in `lib/shopify/transforms/sections/index.ts`, add a `*_SECTION_TYPE` constant and a
   `to…Section(metaobject)` function, and register it in `SECTION_TRANSFORMS`. Read fields with the helpers there
   (`fieldMap`, `text`, `int`, `bool`, `oneOf`, `mediaImage`). The section query in
   `lib/shopify/operations/sections/server.ts` already returns every field and its references through the shared
   fragments in `lib/shopify/fragments/sections/index.ts`; extend the fragments only for a new reference type.
4. **Cache tags**: if the section embeds products or collections, add their tags in `getSectionCommerceTags`
   (`lib/sections/index.ts`) so product and collection webhooks refresh pages that show it.
5. **Component**: add `components/sections/<name>.tsx` (a Server Component by default; put client state in a
   `<name>-client.tsx` leaf), wrap it in `SectionFrame` for scheme and padding, and register it in
   `SECTION_COMPONENTS` in `components/sections/render-sections.tsx`.
6. **Test**: add a unit test in `tests/unit/` for the transform (see `sections-transform.test.ts`).
7. **Content**: create entries in Shopify and add them to the `home` `corbel_page`'s `sections` list.

## Conventions

From [AGENTS.md](../AGENTS.md); read it for the full list.

- **Commerce facts come from Shopify.** Prices, availability, currency, cart totals and customer identity always come
  from Shopify responses. Never hand-write Shopify response types; derive them with `ResultOf<typeof DOC>`.
- **Shopify fetches, Next.js caches.** `lib/shopify/operations/**/server.ts` exports uncached `fetch*`;
  `lib/<domain>/server.ts` wraps them in `get*` with `"use cache"`, `cacheLife` and `cacheTag`. Pages call `get*`.
- **Cart writes go through Hydrogen handlers** (`/api/cart`, `useProductForm`, `useCartForm`), never Server Actions.
- **Shopify HTML** (`body`, `descriptionHtml`, `contentHtml`) is rendered only after `sanitizeShopifyHtml`.
- **Server Components by default**; push `"use client"` to the smallest leaf.
- **Images** use `next/image` with `sizes="100vw"`; internal links use `Link` from `@/components/ui/link`.
- **Copy is inline** beside its component, in English; there is no `t()` runtime.
- **Every new `process.env.X`** gets a row in `.env.example` and an entry in `turbo.json` `globalEnv`.
- **Spacing**: `Container` sets only horizontal padding and max width; `Page` owns top and bottom padding; sibling
  sections go in `Sections`; children carry no outer margins.
- **Style**: alphabetize object keys, union members and export lists; no barrel files; named exports in component
  files; files in `kebab-case`.

## Testing and checks

| Command                       | Runs                                                              |
| ----------------------------- | ----------------------------------------------------------------- |
| `pnpm test`                   | Vitest unit tests (`tests/unit/**/*.test.ts`)                     |
| `pnpm test <file or pattern>` | Only the matching tests                                           |
| `pnpm lint`                   | `oxlint` and the `oxfmt` format check                             |
| `pnpm format`                 | Formats the code, including import order                          |
| `pnpm typecheck`              | `next typegen` and `tsc --noEmit` (no Shopify credentials needed) |
| `pnpm build`                  | Production build (needs the required environment variables)       |

Pure logic gets a test (transforms in `lib/shopify/transforms/**`, helpers in `lib/**/index.ts`), every bug fix adds a
test that fails without the fix, and behavior a unit test cannot reach (focus, media, layout) is checked in a browser
against a store.
