import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";

import type { CommerceLocale } from "@/lib/config/types";
import { getCommerceLocale, isEnabledLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/types";

export async function getLocale(): Promise<Locale> {
  const current = await rootLocale();
  if (!isEnabledLocale(current)) notFound();
  return current;
}

/** The Shopify country and language for the route's locale segment. */
export async function getRouteCommerceLocale(): Promise<CommerceLocale> {
  await getLocale();
  return getCommerceLocale();
}
