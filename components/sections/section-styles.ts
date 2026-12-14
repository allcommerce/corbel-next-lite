/** Liquid's section type and media rules; its `--stack-gap-*` clamps grow between 390px and 1200px viewports. */

/** Liquid's `--radius-md`: media keeps 4px corners whatever the preset's button radius. */
export const MEDIA_RADIUS = "rounded-media";

/** Liquid's slow ease-out for an image that scales inside its frame on hover. */
export const HOVER_TRANSITION =
  "transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/** Liquid's card and tile hover: the image scales by 4%. */
export const HOVER_ZOOM = `${HOVER_TRANSITION} group-hover:scale-[1.04]`;

/** `.eyebrow`: small uppercase label above a heading. */
export const EYEBROW = "text-xs leading-[1.6] font-medium tracking-[0.15em] uppercase";

/** `--stack-gap-3`, 8px → 12px: eyebrow to heading. */
export const GAP_3 = "gap-[clamp(0.5rem,calc(0.5rem+(100vw-390px)*4/810),0.75rem)]";

/** `--stack-gap-4`, 10px → 16px: a heading to the copy under it. */
export const GAP_4 = "gap-[clamp(0.625rem,calc(0.625rem+(100vw-390px)*6/810),1rem)]";

/** `--stack-gap-5`, 12px → 20px: heading to subheading, eyebrow to a split section's heading. */
export const GAP_5 = "gap-[clamp(0.75rem,calc(0.75rem+(100vw-390px)*8/810),1.25rem)]";

/** `--stack-gap-6`, 14px → 24px: heading to body copy. */
export const GAP_6 = "gap-[clamp(0.875rem,calc(0.875rem+(100vw-390px)*10/810),1.5rem)]";

/** `--stack-gap-8`, 20px → 32px: body copy to its actions. */
export const GAP_8 = "gap-[clamp(1.25rem,calc(1.25rem+(100vw-390px)*12/810),2rem)]";

/** `--type-section-heading`. */
export const SECTION_HEADING =
  "font-heading text-[clamp(2rem,3vw,2.5rem)] leading-[1.15] font-normal tracking-[-0.01em] text-balance";

/** Liquid's base `h1`–`h6` leading, for section headings that are plain headings rather than `.section-header__heading`. */
export const BASE_HEADING_LEADING = "leading-[1.2]";

/** Blog strip: phones swipe one card at a time with arrows under it; from 750px a grid without arrows. */
export const BLOG_GRID =
  "-mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-5 overflow-x-auto px-gutter [scrollbar-width:none] min-[750px]:mx-0 min-[750px]:grid min-[750px]:grid-cols-2 min-[750px]:gap-8 min-[750px]:overflow-visible min-[750px]:px-0 min-[990px]:grid-cols-3 [&::-webkit-scrollbar]:hidden";
export const BLOG_CARD = "w-full shrink-0 snap-start min-[750px]:w-auto";
export const BLOG_CONTROLS = "flex justify-center gap-3 min-[750px]:hidden";
