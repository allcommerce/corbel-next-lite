import { cacheLife, cacheTag } from "next/cache";

import type { CommerceLocale } from "@/lib/config/types";
import { getSectionCommerceTags } from "@/lib/sections";
import { DEFAULT_SECTION_PAGES } from "@/lib/sections/defaults";
import type {
  AgeVerifier,
  AnnouncementBar,
  NewsletterPopup,
  SectionPage,
} from "@/lib/sections/types";
import {
  fetchAgeVerifier,
  fetchAnnouncementBar,
  fetchNewsletterPopup,
  fetchSectionPage,
} from "@/lib/shopify/operations/sections/server";

/** Section layout for a route; the `metaobjects` webhook tag refreshes it on any Admin edit. */
export async function getSectionPage(params: {
  handle: string;
  locale: CommerceLocale;
}): Promise<SectionPage | undefined> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects", `metaobject-${params.handle}`);

  const page = await fetchSectionPage(params);
  if (page) {
    const commerceTags = getSectionCommerceTags(page);
    if (commerceTags.length) cacheTag(...commerceTags);
  }
  return page ?? DEFAULT_SECTION_PAGES[params.handle];
}

/** The site-wide bar above the header, from the corbel_announcement_bar entry with this handle. */
export async function getAnnouncementBar(params: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<AnnouncementBar | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects", `metaobject-${params.handle}`);
  return fetchAnnouncementBar(params).catch(() => null);
}

/** The newsletter popup settings, or null when the corbel_newsletter_popup entry is missing or switched off. */
export async function getNewsletterPopup(params: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<NewsletterPopup | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects", `metaobject-${params.handle}`);
  return fetchNewsletterPopup(params).catch(() => null);
}

/** The age gate settings, or null when the corbel_age_verifier entry is missing or switched off. */
export async function getAgeVerifier(params: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<AgeVerifier | null> {
  "use cache: remote";
  cacheLife("max");
  cacheTag("metaobjects", `metaobject-${params.handle}`);
  return fetchAgeVerifier(params).catch(() => null);
}
