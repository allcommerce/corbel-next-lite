import { cn } from "cn";
import type { ReactNode } from "react";

import type { BadgeIconName } from "@/lib/sections/types";

/** The Liquid theme's badge glyphs (snippets/icon-sprite.liquid): 24px line art at a 1.25px stroke. */
const GLYPHS: Record<BadgeIconName, ReactNode> = {
  leaf: (
    <>
      <path d="M5 19C5 10.5 10.5 4.5 20 4c-.5 9.5-6.5 15-15 15Z" /> <path d="M3 21l11-11" />
    </>
  ),
  certificate: (
    <>
      <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2Z" />{" "}
      <path d="M9 7.5h6" /> <path d="M9 11h6" /> <circle cx="12" cy="16" r="2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 2.8v5.7c0 4.4-2.9 7.7-7 9.5-4.1-1.8-7-5.1-7-9.5V5.8Z" />{" "}
      <path d="M9.25 12l2 2 3.5-3.5" />
    </>
  ),
  recycle: (
    <>
      <path d="M20 12a8 8 0 0 0-13.66-5.66" /> <path d="M9.84 6.34h-3.5v-3.5" />{" "}
      <path d="M4 12a8 8 0 0 0 13.66 5.66" /> <path d="M14.16 17.66h3.5v3.5" />
    </>
  ),
  droplet: (
    <>
      <path d="M12 2.5s-7 7.5-7 12.5a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5Z" />{" "}
      <path d="M9 15a3 3 0 0 0 3 3" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="6.5" /> <circle cx="12" cy="9" r="2.5" />{" "}
      <path d="M8.2 14.3 7 21.5l5-2.5 5 2.5-1.2-7.2" />
    </>
  ),
  delivery: (
    <>
      <path d="M13 17V7H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1" />{" "}
      <path d="M13 10h3.6a1 1 0 0 1 .8.4l2.4 3.1a1 1 0 0 1 .2.6V16a1 1 0 0 1-1 1" />{" "}
      <path d="M8 17h7" /> <circle cx="6" cy="17" r="2" /> <circle cx="17" cy="17" r="2" />
    </>
  ),
  return: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />{" "}
      <path d="M8 9.5h6.5a2.5 2.5 0 0 1 0 5H10" /> <path d="M10.5 7 8 9.5l2.5 2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" /> <path d="M3.5 10h17" />{" "}
      <path d="M8 3v4" /> <path d="M16 3v4" /> <path d="M12 15h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" /> <path d="M12 7.5V12l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />{" "}
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2" /> <circle cx="18" cy="6" r="2" />{" "}
      <path d="M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" /> <path d="M3.5 7l8.5 6 8.5-6" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9.5L5 20.5V17H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />{" "}
      <path d="M7.5 9.5h9" /> <path d="M7.5 12.5h6" />
    </>
  ),
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="8.5" /> <path d="M8.5 12.2l2.3 2.3 4.7-4.7" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.3V4.5a1 1 0 0 1 1-1h7.8a1 1 0 0 1 .7.3l7.7 7.7a1 1 0 0 1 0 1.4l-7.8 7.8a1 1 0 0 1-1.4 0L3.8 13a1 1 0 0 1-.3-.7Z" />{" "}
      <circle cx="8" cy="8" r="1.5" />
    </>
  ),
  parcel: (
    <>
      <rect x="3.5" y="7" width="17" height="13" rx="1.5" /> <path d="M3.5 11.5h17" />{" "}
      <path d="M12 7v13" /> <path d="M12 7c-1.2-2.8-5-3.2-4.6-.6" />{" "}
      <path d="M12 7c1.2-2.8 5-3.2 4.6-.6" />
    </>
  ),
  signature: (
    <>
      <path d="M12 20h9" /> <path d="M16.4 3.6a2 2 0 0 1 2.8 2.8L7 18.6l-4 1 1-4Z" />
    </>
  ),
  kiln: (
    <>
      <path d="M5 20v-9a7 7 0 0 1 14 0v9" /> <path d="M3 20h18" />{" "}
      <path d="M9.5 20v-4a2.5 2.5 0 0 1 5 0v4" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="5" r="1.8" /> <path d="M11 6.6 6.5 20" /> <path d="M13 6.6 17.5 20" />{" "}
      <path d="M8 15.5a9 9 0 0 0 8 0" />
    </>
  ),
  grain: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" /> <path d="M8 4c0 4 3 5 3 8s-3 4-3 8" />{" "}
      <path d="M14 4c0 3 2.5 4.5 2.5 8S14 16.5 14 20" />
    </>
  ),
  chisel: (
    <>
      <path d="M14 3.5l6.5 6.5-2.5 2.5-6.5-6.5Z" /> <path d="M11.5 6 4.5 13l-1 7.5 7.5-1 7-7" />
    </>
  ),
  needle: (
    <>
      <path d="M5 19 17.5 6.5" />{" "}
      <path d="M17.5 6.5a1.5 1.5 0 1 1 2.1-2.1 1.5 1.5 0 0 1-2.1 2.1Z" />{" "}
      <path d="M18.5 5.5C21 9 17 13 12 13s-8 3-8 7" />
    </>
  ),
  spool: (
    <>
      <path d="M7.5 3.5h9" /> <path d="M7.5 20.5h9" /> <path d="M9 3.5v17" />{" "}
      <path d="M15 3.5v17" /> <path d="M9 8l6 2.5" /> <path d="M9 12.5l6 2.5" />
    </>
  ),
  swatch: (
    <>
      <path d="M9 4.6l8.8 2.4a1 1 0 0 1 .7 1.2l-3.2 11.6" />{" "}
      <rect x="4" y="7" width="9" height="13.5" rx="1.5" /> <circle cx="8.5" cy="10.5" r="1" />
    </>
  ),
  tape: (
    <>
      <circle cx="10" cy="11" r="7" /> <circle cx="10" cy="11" r="2" />{" "}
      <path d="M10 18h11v-3.5h-4" /> <path d="M14 18v-1.5" /> <path d="M17.5 18v-1.5" />
    </>
  ),
  ruler: (
    <>
      <path d="M3.5 15.5 15.5 3.5l5 5-12 12Z" /> <path d="M7.5 11.5l2 2" />{" "}
      <path d="M10.5 8.5l2 2" /> <path d="M13.5 5.5l2 2" />
    </>
  ),
  hourglass: (
    <>
      <path d="M6.5 3h11" /> <path d="M6.5 21h11" />{" "}
      <path d="M7.5 3v2.5c0 2.5 4.5 4 4.5 6.5s-4.5 4-4.5 6.5V21" />{" "}
      <path d="M16.5 3v2.5c0 2.5-4.5 4-4.5 6.5s4.5 4 4.5 6.5V21" /> <path d="M9.5 18.5h5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.5" />{" "}
      <path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" />
    </>
  ),
  coaster: (
    <>
      <path d="M4 10c0-1.9 3.6-3.5 8-3.5s8 1.6 8 3.5-3.6 3.5-8 3.5S4 11.9 4 10Z" />{" "}
      <path d="M4 10v3.5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V10" />
    </>
  ),
  cushion: (
    <>
      <path d="M5 5c2.5 1 11.5 1 14 0-1 2.5-1 11.5 0 14-2.5-1-11.5-1-14 0 1-2.5 1-11.5 0-14Z" />{" "}
      <path d="M12 12h.01" />
    </>
  ),
  hanger: (
    <>
      <path d="M12 7.5V7a2 2 0 1 0-2-2" />{" "}
      <path d="M12 7.5l-8.4 6.8a1.2 1.2 0 0 0 .8 2.2h15.2a1.2 1.2 0 0 0 .8-2.2Z" />
    </>
  ),
  button: (
    <>
      <circle cx="12" cy="12" r="8.5" /> <circle cx="10.2" cy="10.2" r="1" />{" "}
      <circle cx="13.8" cy="10.2" r="1" /> <circle cx="10.2" cy="13.8" r="1" />{" "}
      <circle cx="13.8" cy="13.8" r="1" />
    </>
  ),
  "no-dryer": (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" /> <circle cx="12" cy="12" r="5.5" />{" "}
      <path d="M5.5 5.5l13 13" /> <path d="M18.5 5.5l-13 13" />
    </>
  ),
  plate: (
    <>
      <circle cx="12" cy="12" r="8.5" /> <circle cx="12" cy="12" r="5" />
    </>
  ),
  vase: (
    <>
      <path d="M9.5 3h5" />{" "}
      <path d="M10 3v2.5c0 1.5-4 3.5-4 8.5 0 4 2.5 7 6 7s6-3 6-7c0-5-4-7-4-8.5V3" />
    </>
  ),
  lamp: (
    <>
      <path d="M8 3h8l3 7H5Z" /> <path d="M12 10v11" /> <path d="M8.5 21h7" />
    </>
  ),
  tile: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />{" "}
      <rect x="13" y="4" width="7" height="7" rx="1.5" />{" "}
      <rect x="4" y="13" width="7" height="7" rx="1.5" />{" "}
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  flask: (
    <>
      <path d="M9.5 3h5" /> <path d="M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />{" "}
      <path d="M7.5 15h9" />
    </>
  ),
  list: (
    <>
      <path d="M9 7h11" /> <path d="M9 12h11" /> <path d="M9 17h7" /> <path d="M4.5 7h.01" />{" "}
      <path d="M4.5 12h.01" /> <path d="M4.5 17h.01" />
    </>
  ),
  refill: (
    <>
      <path d="M10 3h4" />{" "}
      <path d="M10.5 3v3.2L8 9.5V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9.5l-2.5-3.3V3" />{" "}
      <path d="M14 15a2 2 0 1 1-.6-1.4" /> <path d="M13.6 12.1v1.6H12" />
    </>
  ),
  dropper: (
    <>
      <path d="M10 3h4a1 1 0 0 1 1 1v3H9V4a1 1 0 0 1 1-1Z" /> <path d="M8 7h8" />{" "}
      <path d="M10 7v9l2 3 2-3V7" /> <path d="M12 21.5h.01" />
    </>
  ),
  tube: (
    <>
      <path d="M6.5 3h11" /> <path d="M7.2 5.5h9.6" />{" "}
      <path d="M7 3l1 13.6a1 1 0 0 0 1 .9h6a1 1 0 0 0 1-.9L17 3" />{" "}
      <path d="M10 17.5V20a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2.5" />
    </>
  ),
  foam: (
    <>
      <circle cx="9" cy="14" r="5" /> <circle cx="16.5" cy="9" r="3.5" />{" "}
      <circle cx="16.5" cy="17.5" r="2" /> <circle cx="7" cy="5.5" r="1.5" />
    </>
  ),
  spray: (
    <>
      <rect x="6" y="10" width="9" height="11" rx="2" /> <path d="M8.5 10V7.5h4V10" />{" "}
      <path d="M8.5 7.5V4h5v3.5" /> <path d="M13.5 5H16" /> <path d="M19 4h.01" />{" "}
      <path d="M20.5 7h.01" /> <path d="M19 10h.01" />
    </>
  ),
  brief: (
    <>
      <path d="M13 21H6.5A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3H14l5 5v3" />{" "}
      <path d="M14 3v5h5" /> <path d="M19.4 13.6a1.6 1.6 0 0 1 2.3 2.3l-4.8 4.8-3 .7.7-3Z" />
    </>
  ),
  glaze: (
    <>
      <path d="M3.5 9h17c0 5-3.8 9-8.5 9S3.5 14 3.5 9Z" /> <path d="M9.5 20.5h5" />{" "}
      <path d="M14 9v3a1.2 1.2 0 0 0 2.4 0V9" />
    </>
  ),
  coat: (
    <>
      <path d="M9.5 3.5 7 4.8 5.5 13l2 .4V21h9v-7.6l2-.4L17 4.8l-2.5-1.3" />{" "}
      <path d="M9.5 3.5 12 8.5l2.5-5" /> <path d="M12 8.5V21" />
    </>
  ),
  jacket: (
    <>
      <path d="M8.5 3.5 5 5.5 3.5 13l2.5.5V19h12v-5.5l2.5-.5L19 5.5l-3.5-2" />{" "}
      <path d="M8.5 3.5 12 11l3.5-7.5" /> <path d="M12 11v8" /> <path d="M7.5 14.5h2" />
    </>
  ),
  sweater: (
    <>
      <path d="M9 4h6l4.5 2L21 14l-2.5.5-1-5V20h-11V9.5l-1 5L3 14l1.5-8Z" />{" "}
      <path d="M9 4c0 1.5 1.3 2.5 3 2.5S15 5.5 15 4" /> <path d="M6.5 17.5h11" />
    </>
  ),
  trousers: (
    <>
      <path d="M6.5 3.5h11l1 17.5h-4.5L12 10l-2 11H5.5Z" /> <path d="M6.5 7h11" />
    </>
  ),
  barrier: (
    <>
      <path d="M12 3 3 7.5l9 4.5 9-4.5Z" /> <path d="M3 12l9 4.5 9-4.5" />{" "}
      <path d="M3 16.5 12 21l9-4.5" />
    </>
  ),
  yarn: (
    <>
      <circle cx="11" cy="11" r="7.5" /> <path d="M4.5 8.5c4 .5 9 4.5 11 9.5" />{" "}
      <path d="M7.5 4.6c3.5 1.5 7.5 6 8.6 10.5" /> <path d="M16.3 16.3c1.5 1.7 3 2.7 4.7 3.2" />
    </>
  ),
  scissors: (
    <>
      <circle cx="6" cy="6" r="2.5" /> <circle cx="6" cy="18" r="2.5" /> <path d="M20 4 8.1 15.9" />{" "}
      <path d="M14.5 14.5 20 20" /> <path d="M8.1 8.1 12 12" />
    </>
  ),
  cloth: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" /> <path d="M3.5 9.5h17" />{" "}
      <path d="M3.5 14.5h17" /> <path d="M9.5 3.5v17" /> <path d="M14.5 3.5v17" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20C6 16.5 3.5 13 3.5 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.5c0 3.5-2.5 7-8.5 10.5Z" />
    </>
  ),
};

interface BadgeIconProps {
  className?: string;
  name: BadgeIconName;
}

export function BadgeIcon({ className, name }: BadgeIconProps) {
  return (
    <svg
      aria-hidden
      className={cn("[&_*]:[vector-effect:non-scaling-stroke]", className)}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
    >
      {GLYPHS[name]}
    </svg>
  );
}
