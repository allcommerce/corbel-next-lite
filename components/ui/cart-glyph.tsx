import type { ComponentProps } from "react";

/** Liquid's `icon-cart`: a square shopping bag with its handle inside, at a 1.25px screen stroke. */
export function CartGlyph(props: ComponentProps<"svg">) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
      {...props}
    >
      <path
        d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"
        vectorEffect="non-scaling-stroke"
      />
      <path d="M3 6h18" vectorEffect="non-scaling-stroke" />
      <path d="M16 10a4 4 0 0 1-8 0" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
