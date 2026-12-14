/** Liquid's `.filter-toggle` (the field border on phones), shared by the streamed toolbar's button and its pending stand-in so the box never changes. */
export const FILTER_TOGGLE_CLASS_NAME =
  "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-transparent px-4 py-2 text-xs font-medium text-foreground button-type transition-colors hover:border-foreground hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring motion-reduce:transition-none max-[750px]:size-11 max-[750px]:justify-center max-[750px]:border-input max-[750px]:px-0 [&_svg]:size-4";

/** On phones the toggle is an icon button, its label kept for screen readers, as in the Liquid toolbar. */
export const FILTER_TOGGLE_LABEL_CLASS_NAME = "max-[750px]:sr-only";
