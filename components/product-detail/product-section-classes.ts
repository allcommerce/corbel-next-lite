/** Liquid's `--type-product-subheading`, 24px on phones to 32px: the product page's own section headings. */
export const PRODUCT_SUBHEADING = "font-heading text-[clamp(1.5rem,2.4vw,2rem)] font-normal";

/**
 * Liquid's section header trims its heading to the cap line top and bottom, so the gaps around it are the gaps the
 * eye sees; without text-box, half of (line − cap) comes off each edge.
 */
export const SECTION_HEADING_TRIM =
  "[text-box:trim-both_cap_alphabetic] not-supports-[text-box:trim-both_cap_alphabetic]:my-[calc((1cap-1lh)/2)]";

/** Liquid's `.complementary .container`: 48px above and below on phones, 80px from 641px. */
export const COMPLEMENTARY_SECTION_CLASS = "grid gap-8 py-12 min-[641px]:gap-16 min-[641px]:py-20";

/**
 * Liquid's `.comp-grid`: two columns to 1024px, then four. Its cards keep a two-line title row and the 12px row
 * under the price, but not the related grid's second price line.
 */
export const COMPLEMENTARY_GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-10 min-[641px]:gap-x-5 min-[641px]:gap-y-12 min-[1025px]:grid-cols-4 [&_[data-slot=product-card-title]]:min-h-[calc(1lh+1cap+0.6em)] [&_[data-slot=product-card-price]]:text-sm [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:h-3 [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:content-['']";

// Liquid trims `.section-header > :first-child` at the cap line only; the view-all link is the last child, so the heading keeps its line below the baseline.
const SECTION_HEADING_TRIM_START =
  "[text-box:trim-start_cap_alphabetic] not-supports-[text-box:trim-both_cap_alphabetic]:mt-[calc((1cap-1lh)/2)]";

/** Liquid's product template sets every section heading in `--type-product-subheading`; this one leads its view-all link. */
export const COMPLEMENTARY_HEADING_CLASS = `${PRODUCT_SUBHEADING} ${SECTION_HEADING_TRIM_START} leading-[1.15]`;

/**
 * Liquid's product template pads recently viewed 48px above and 80px below, times 0.75 from 750px and 0.5 on phones.
 * It cancels the product page grid's `gap-10` (tests/unit/recently-viewed.test.ts keeps the two together), so the section's own padding is the space above it.
 */
export const RECENTLY_VIEWED_SECTION_CLASS =
  "-mt-10 pt-6 pb-10 min-[750px]:pt-9 min-[750px]:pb-15 min-[990px]:pt-12 min-[990px]:pb-20";

/**
 * Liquid's recently viewed: `.section-header` 32px above the grid on phones and 64px from 750px. The gap lives on
 * the section, since the heading's text-box fallback sets its own block margins.
 */
export const RECENTLY_VIEWED_STACK_CLASS = "grid gap-8 min-[750px]:gap-16";

/** Liquid's `.section-header` on the product template: centred, in the product subheading size. */
export const RECENTLY_VIEWED_HEADING_CLASS = `${PRODUCT_SUBHEADING} ${SECTION_HEADING_TRIM} text-center leading-[1.15] text-balance`;

/** Liquid's `.recently-viewed__grid`: 2, 3 then 4 columns; one-line titles; the 12px row cards without swatches keep. */
export const RECENTLY_VIEWED_GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-10 min-[750px]:grid-cols-3 min-[750px]:gap-x-4 min-[990px]:grid-cols-4 min-[990px]:gap-x-5 min-[990px]:gap-y-12 [&_[data-slot=product-card-title]]:block [&_[data-slot=product-card-title]]:truncate [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:h-3 [&_[data-slot=product-card-content]:not(:has([data-slot=product-card-swatches]))]:after:content-['']";

/** Liquid's recently viewed `products_to_show` on the product template. */
export const RECENTLY_VIEWED_LIMIT = 4;
