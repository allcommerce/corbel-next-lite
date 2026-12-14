import type { MenuItem } from "@/lib/menu/types";

export const DEFAULT_COPYRIGHT = "© {year} {shop}. All rights reserved.";

export function formatCopyright(template: string, { shop, year }: { shop: string; year: number }) {
  return template.replaceAll("{year}", String(year)).replaceAll("{shop}", shop);
}

/** A linked column heading's destination, repeated where the mobile accordion turns the heading into a toggle; null without one or when a child already links there. */
export function footerColumnLink(column: MenuItem): string | null {
  const { items, url } = column;
  if (!url || url === "#" || items.some((item) => item.url === url)) return null;
  return url;
}
