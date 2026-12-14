# Shopify content

The storefront works on a fresh store with no content setup: products, collections, cart, search, journal and pages come
from your catalog, and the home page shows built-in defaults (a hero with two slides, from `lib/sections/defaults.ts`).
Everything below is optional, except the menus you will want first.

- [Menus](#menus)
- [Pages, blog and policies](#pages-blog-and-policies)
- [Product metafields](#product-metafields)
- [Collections and Search & Discovery](#collections-and-search--discovery)
- [Metaobjects: setting them up by hand](#metaobjects-setting-them-up-by-hand)
- [Site-wide metaobjects](#site-wide-metaobjects)
- [Home page sections](#home-page-sections)
- [Brand, policies and payment icons](#brand-policies-and-payment-icons)

## Menus

Create these under **Content → Menus** (in older admins, **Online Store → Navigation**). The handles are fixed in code.

| Menu handle | Used by                                             | Structure                                                                                                                             |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `main-menu` | Header and menu drawer (`components/nav/index.tsx`) | Up to three levels. A top-level item whose title matches a `corbel_mega_menu` entry's `trigger` opens that mega menu.                 |
| `footer`    | Footer columns (`components/footer/index.tsx`)      | Each top-level item is a column heading with its child links. Up to 4 columns, or 3 when the `corbel_footer` entry has a text column. |

A missing menu renders as empty, with no error. Menu edits send no webhook: call `/api/revalidate?tag=menus` (see
[Getting started](getting-started.md#content-without-a-webhook-apirevalidate)). A collection webhook also refreshes
menus, since mega menus embed collection images.

## Pages, blog and policies

- **Pages** live at `/pages/<handle>` and show the page title and body. Edit the body in **Content → Pages**; changes
  need `/api/revalidate?tag=pages`.
- **Blog** (the journal): blogs live at `/blogs/<handle>`, articles at `/blogs/<handle>/<article>`, tag pages at
  `/blogs/<handle>/tagged/<tag>`. No code fixes the blog handle: link to your blog from a menu, and set `blog_handle`
  on a blog posts section (blank reads `news`). The tag pill row is off by default (`blog.tagFilter.isEnabled`). Call
  `/api/revalidate?tag=blogs&tag=articles` after edits.
- **Policies** (**Settings → Policies**) live at `/policies/<handle>`; refresh with `tag=policies`.

## Product metafields

| Namespace.key                                                                             | Type                       | Used for                                                                      |
| ----------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------- |
| `product.materials`                                                                       | Multi-line text            | "Materials" tab                                                               |
| `product.dimensions`                                                                      | Multi-line text            | "Dimensions" tab                                                              |
| `product.care`                                                                            | Multi-line text            | "Care" tab                                                                    |
| `product.shipping`                                                                        | Multi-line text            | "Shipping & returns" tab                                                      |
| `product.highlights`                                                                      | List of single-line text   | Bullet points under the SKU                                                   |
| `custom.fbt_products`                                                                     | List of product references | "Frequently bought together" companions                                       |
| `shopify--discovery--product_recommendation.related_products` / `.complementary_products` | Product lists              | Related and complementary recommendations (set in the Search & Discovery app) |

Add each definition under **Settings → Custom data → Products → Add definition** and turn on **Storefronts** access, or
the Storefront API returns nothing for it. A product with none of these still renders; the tabs and bullets simply do
not appear.

## Collections and Search & Discovery

- **Filters** (drawer on collections and search) come from **Apps → Search & Discovery → Filters**. Without filters the
  filter button shows nothing to choose.
- **Sort order**: set it in admin, then mirror it in `collections.defaultSortBy`; see
  [Configuration](configuration.md#collectionsdefaultsortby).
- **Sales channels**: publish collections and products to the Headless storefront's channel, or the Storefront API
  cannot see them.

## Metaobjects: setting them up by hand

Home page sections and the site-wide settings below are metaobjects. Each one needs a definition you create yourself.

1. In Shopify admin, open **Settings → Custom data → Metaobjects → Add definition**.
2. Use the type shown in the tables below (`corbel_…`) as the **handle/type** and the field **keys** exactly as listed;
   the code reads fields by key. Pick the field type that matches (single-line text, multi-line text, boolean,
   integer, file, collection or product reference, or a list of metaobject references).
3. Turn on **Storefronts** access (`PUBLIC_READ`) on the definition, or the storefront cannot read it.
4. Create an entry, then publish it. Entries that are drafts are not returned.

Keep at least the fields you fill in; any key you leave out falls back to the default shown. Changes show after the
metaobject webhook fires or you call `/api/revalidate?tag=metaobjects`
([Getting started](getting-started.md#connect-shopify-webhooks-cache-revalidation)). The Storefront token also needs the
`unauthenticated_read_metaobjects` permission.

## Site-wide metaobjects

Each is found by its fixed entry handle. Create the entry with exactly that handle.

| Type                      | Entry handle       | Fields (key: type)                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corbel_announcement_bar` | `announcement-bar` | `messages`: list of single-line text (required; plain text, or JSON `{"text":"…","link":"/path"}` for a message with its own link), `link`: text, `color_scheme`: `scheme-1`…`scheme-6`, `rotate_seconds`: integer 3-10                                                                                                                                                |
| `corbel_footer`           | `footer`           | `description`: multi-line text, `show_newsletter`: boolean, `visit_heading`: text, `visit_text`: multi-line text (one line each), `visit_link_label`: text, `visit_link_url`: text, `copyright_text`: text (`{year}` and `{shop}` are filled in)                                                                                                                       |
| `corbel_pdp_story`        | `pdp-story`        | `eyebrow`, `heading`: text, `text`: multi-line (blank line between paragraphs), `image`: image file, `link_label`, `link_url`: text, `color_scheme`. The band shows below every product; its handle is `pdp.storyHandle`.                                                                                                                                              |
| `corbel_newsletter_popup` | `newsletter-popup` | `enabled`: boolean (default off), `heading`, `text`, `image`, `button_label`, `success_message`, `trigger`: `delay`, `scroll` or `either`, `delay_seconds`: 0-60, `scroll_percent`: 10-90, `dismiss_days`: 1-365. Needs an Admin credential ([Getting started](getting-started.md#optional)).                                                                          |
| `corbel_age_verifier`     | `age-verifier`     | `enabled`: boolean (default off), `heading`, `minimum_age_text`, `confirm_label`, `decline_label`, `declined_message`, `color_scheme`                                                                                                                                                                                                                                  |
| `corbel_mega_menu`        | any                | `trigger`: text (required; the `main-menu` item title that opens the panel, case and outer spaces ignored), `promo_image`: image, `image_ratio`: `banner`, `landscape`, `portrait`, `square`, `wide` or `adapt`, `heading`, `subheading`, `button_label`, `link`: text, `featured_collection`: collection reference, `featured_count`: 0-6, `show_thumbnails`: boolean |

Add a text field `title` ("Admin label") to each definition if you want a readable name in the admin list; the code
does not read it.

## Home page sections

The home page is the `corbel_page` entry with handle `home`. Its `sections` field is an ordered list of section
metaobjects. Without that entry the built-in defaults render.

1. Create the child definitions you need (slides, tiles, items, hotspots; see the tables), then the section definitions,
   then `corbel_page`.
2. `corbel_page`: one field, `sections`, a **list of metaobject references** accepting the section types below (up to
   30 entries are read).
3. Create the section entries, add them to the `home` page entry in the order you want, and publish.

Every section below also has these shared fields, all optional: `eyebrow`, `heading`, `subheading` (text),
`header_alignment` (`center` or `left`), `color_scheme` (`scheme-1`…`scheme-6`, default `scheme-1`), `padding_top` and
`padding_bottom` (integer 0-160, default 80). Links accept `/path` or `https://…` only. Unknown section types are skipped.

| Section type                         | Fields besides the shared ones                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corbel_section_hero`                | `slides`: list of `corbel_hero_slide` (required), `autoplay`: boolean, `autoplay_interval`: 3-15, `transition`: `fade` or `slide`, `height` and `mobile_height`: `small`, `medium`, `large` or `full`, `show_arrows`, `show_pagination`, `pause_on_hover`, `overlay_header` (transparent header, first section only): boolean, `color_scheme`                                                                    |
| `corbel_hero_slide`                  | `heading`, `eyebrow`, `text`, `image` and `image_mobile` (images), `video` (video file, muted loop) or `video_external_url` (YouTube/Vimeo URL), `button_label`/`button_link`, `button_label_2`/`button_link_2`, `content_position` (`top-left` … `bottom-right`, nine values), `text_alignment`: `left`, `center` or `right`, `overlay_opacity`: 0-100, `overlay_style`: `scrim` or `box`, `overlay_color`: hex |
| `corbel_section_collection_grid`     | `collections`: list of collection references (required), `layout`: `grid` or `bento` (first tile large), `titles`: multi-line text, one card title per collection (a blank line keeps the collection's own title)                                                                                                                                                                                                |
| `corbel_section_editorial_collage`   | `tiles`: list of `corbel_collage_tile` (required)                                                                                                                                                                                                                                                                                                                                                                |
| `corbel_collage_tile`                | `kind`: `image` or `quote`, `title`, `image`, `link`, `span`: `default` or `large`, `quote`: multi-line text, `attribution`                                                                                                                                                                                                                                                                                      |
| `corbel_section_featured_collection` | `collection`: collection reference (empty: whole catalog), `products_count`: 2-12, `layout`: `grid` or `carousel`, `columns_desktop`: 2-5, `show_vendor`: boolean, `view_all_label`, `view_all_link`                                                                                                                                                                                                             |
| `corbel_section_image_with_text`     | `image`, `image_position`: `left` or `right`, `image_width`: `narrow`, `equal` or `wide`, `image_ratio`: `landscape`, `portrait` or `square`, `text`: multi-line, `button_label`, `button_link`, `button_style`: `outline` or `link`                                                                                                                                                                             |
| `corbel_section_hotspot`             | `image` (required), `hotspots`: list of `corbel_hotspot`                                                                                                                                                                                                                                                                                                                                                         |
| `corbel_hotspot`                     | `product`: product reference (required), `position_x` and `position_y`: 0-100 (percent from left and top)                                                                                                                                                                                                                                                                                                        |
| `corbel_section_trust_strip`         | `items`: list of `corbel_trust_item` (required), `layout`: `stacked` or `inline`                                                                                                                                                                                                                                                                                                                                 |
| `corbel_trust_item`                  | `label`: text (required), `description`: text, `icon`: a name from `BADGE_ICONS` in `lib/sections/types.ts`, or `none`                                                                                                                                                                                                                                                                                           |
| `corbel_section_blog_posts`          | `blog_handle`: text (blank: `news`), `articles_count`: 2-6, `view_all_label`, `view_all_link`                                                                                                                                                                                                                                                                                                                    |
| `corbel_section_rich_text`           | `body`: multi-line (blank line between paragraphs), `button_label`, `button_link`, `text_alignment`: `left` or `center`, `content_width`: 40-100 (blank: reading measure)                                                                                                                                                                                                                                        |

Section entries that would render empty (no slides, no collections, no image) are skipped.

## Brand, policies and payment icons

- **Logo and shop name**: **Settings → Brand**; refresh with `tag=brand`. Without a logo the header shows `site.name`.
- **Payment icons** in the footer come from the store's enabled payment methods.
- **Cookie banner**: Shopify's Customer Privacy banner, configured in **Settings → Customer privacy**
  (`analytics.shopify.consent` in [Configuration](configuration.md#customer-accounts-analytics-and-platform-features)).
