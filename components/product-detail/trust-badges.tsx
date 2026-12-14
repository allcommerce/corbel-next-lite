import type { ReactNode } from "react";

const ICON_PROPS = {
  "aria-hidden": true,
  className: "size-4 shrink-0 opacity-50",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  viewBox: "0 0 16 16",
} as const;

// The card glyph is drawn inline in Liquid; the clock and shield come from its sprite at a 1.25px screen stroke.
const SPRITE_PROPS = {
  ...ICON_PROPS,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 1.25,
  viewBox: "0 0 24 24",
} as const;

const BADGES: { icon: ReactNode; label: string }[] = [
  {
    icon: (
      <svg {...ICON_PROPS}>
        <rect height="10" rx="1.5" width="14" x="1" y="3.5" />
        <path d="M1 7h14" />
      </svg>
    ),
    label: "Secure checkout",
  },
  {
    icon: (
      <svg {...SPRITE_PROPS}>
        <circle cx="12" cy="12" r="8.5" vectorEffect="non-scaling-stroke" />
        <path d="M12 7.5V12l3 2" vectorEffect="non-scaling-stroke" />
      </svg>
    ),
    label: "Free shipping on qualifying orders",
  },
  {
    icon: (
      <svg {...SPRITE_PROPS}>
        <path
          d="M12 3l7 2.8v5.7c0 4.4-2.9 7.7-7 9.5-4.1-1.8-7-5.1-7-9.5V5.8Z"
          vectorEffect="non-scaling-stroke"
        />
        <path d="M9.25 12l2 2 3.5-3.5" vectorEffect="non-scaling-stroke" />
      </svg>
    ),
    label: "Easy returns",
  },
];

/** Liquid's trust row: one wrapping line of small muted items under a hairline. */
export function TrustBadges() {
  return (
    <ul
      className="flex flex-wrap gap-4 border-t border-border py-5 sm:gap-6"
      data-slot="trust-badges"
    >
      {BADGES.map(({ icon, label }) => (
        <li className="flex items-center gap-2 text-xs text-muted-foreground" key={label}>
          {icon}
          {label}
        </li>
      ))}
    </ul>
  );
}
