import type { ComponentProps } from "react";

/** Liquid's `icon-pause-solid`: two slim rounded bars, lighter than a stroked pause. */
export function PauseGlyph(props: ComponentProps<"svg">) {
  return (
    <svg aria-hidden="true" fill="currentColor" focusable="false" viewBox="0 0 24 24" {...props}>
      <rect height="14" rx="1.25" width="2.5" x="7.5" y="5" />
      <rect height="14" rx="1.25" width="2.5" x="14" y="5" />
    </svg>
  );
}

/** Liquid's `icon-play-solid`: a rounded triangle sized to carry the pause bars' weight. */
export function PlayGlyph(props: ComponentProps<"svg">) {
  return (
    <svg aria-hidden="true" fill="currentColor" focusable="false" viewBox="0 0 24 24" {...props}>
      <path d="M8.5 6.7Q8.5 5.5 9.51 6.15L17.49 11.35Q18.5 12 17.49 12.65L9.51 17.85Q8.5 18.5 8.5 17.3Z" />
    </svg>
  );
}
