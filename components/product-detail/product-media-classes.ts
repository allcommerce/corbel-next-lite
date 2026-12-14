/**
 * One slide of the phone carousel: Liquid's strip less a 24px peek and the 8px gap on each side. Centre-snapped, so a
 * middle slide shows both neighbours while the first and last clamp flush with the strip; a lone slide takes it all.
 */
export const CAROUSEL_SLIDE_CLASS =
  "relative aspect-4/5 w-[calc(100%-4rem)] shrink-0 snap-center snap-always overflow-hidden rounded-media only:w-full";

/** The strip the slides scroll in, with Liquid's 8px gallery gap. */
export const CAROUSEL_TRACK_CLASS = "flex gap-2";

/**
 * Liquid's stacked gallery on a two-column grid: the lead across, then pairs, a lone last tile across. Tiles are
 * counted "of [data-slot=media-tile]" because React's streaming <template> sits beside a pending colour slot and
 * would otherwise take :first-child.
 */
export const STACKED_GALLERY_CLASS =
  "[&>:nth-child(1_of_[data-slot=media-tile])]:col-span-2 [&>:nth-last-child(1_of_[data-slot=media-tile]):nth-child(even_of_[data-slot=media-tile])]:col-span-2";
