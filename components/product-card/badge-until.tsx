"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Cards are cached past the badge's end date, so it is dropped after mount; the badge is absolute, so nothing moves. */
export function BadgeUntil({ children, until }: { children: ReactNode; until: string }) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(Date.now() >= Date.parse(until));
  }, [until]);
  return expired ? null : children;
}
