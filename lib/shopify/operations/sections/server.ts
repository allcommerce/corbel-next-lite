import { gql } from "@shopify/hydrogen";

import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import type { FooterSettings } from "@/lib/footer/types";
import type { MegaMenu } from "@/lib/menu/types";
import type { ProductStory } from "@/lib/product/types";
import type {
  AgeVerifier,
  AnnouncementBar,
  NewsletterPopup,
  SectionPage,
} from "@/lib/sections/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import {
  SECTION_CHILD_METAOBJECT_FRAGMENT,
  SECTION_PAGE_FRAGMENT,
} from "@/lib/shopify/fragments/sections";
import { storefront } from "@/lib/shopify/storefront/server";
import {
  AGE_VERIFIER_TYPE,
  ANNOUNCEMENT_BAR_TYPE,
  FOOTER_TYPE,
  MEGA_MENU_TYPE,
  NEWSLETTER_POPUP_TYPE,
  PAGE_METAOBJECT_TYPE,
  PDP_STORY_TYPE,
  toAgeVerifier,
  toAnnouncementBar,
  toFooterSettings,
  toMegaMenu,
  toNewsletterPopup,
  toProductStory,
  toSectionPage,
} from "@/lib/shopify/transforms/sections";

const GET_SECTION_PAGE_QUERY = gql(
  `#graphql
  query getSectionPage($handle: String!, $type: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    metaobject(handle: { handle: $handle, type: $type }) {
      ...SectionPage
    }
  }
`,
  [SECTION_PAGE_FRAGMENT],
);

export async function fetchSectionPage({
  handle,
  locale,
}: {
  handle: string;
  locale: CommerceLocale;
}): Promise<SectionPage | undefined> {
  const response = await storefront.request(GET_SECTION_PAGE_QUERY, {
    locale,
    variables: { handle, type: PAGE_METAOBJECT_TYPE },
  });
  assertStorefrontOk(response, "getSectionPage");

  const page = response.data.metaobject;
  if (!page) return undefined;

  return toSectionPage(page);
}

// Site-wide settings entries (announcement bar, popup, age gate): one metaobject by handle and type.
const GET_SITE_METAOBJECT_QUERY = gql(
  `#graphql
  query getSiteMetaobject($handle: String!, $type: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    metaobject(handle: { handle: $handle, type: $type }) {
      ...SectionChildMetaobject
    }
  }
`,
  [SECTION_CHILD_METAOBJECT_FRAGMENT],
);

async function fetchSiteMetaobject(handle: string, type: string, locale: CommerceLocale) {
  const response = await storefront.request(GET_SITE_METAOBJECT_QUERY, {
    locale,
    variables: { handle, type },
  });
  assertStorefrontOk(response, "getSiteMetaobject");
  return response.data.metaobject;
}

export async function fetchAnnouncementBar({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<AnnouncementBar | null> {
  const metaobject = await fetchSiteMetaobject(handle, ANNOUNCEMENT_BAR_TYPE, locale);
  return metaobject ? toAnnouncementBar(metaobject) : null;
}

export async function fetchFooterSettings({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<FooterSettings | null> {
  const metaobject = await fetchSiteMetaobject(handle, FOOTER_TYPE, locale);
  return metaobject ? toFooterSettings(metaobject) : null;
}

export async function fetchProductStory({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<ProductStory | null> {
  const metaobject = await fetchSiteMetaobject(handle, PDP_STORY_TYPE, locale);
  return metaobject ? toProductStory(metaobject) : null;
}

export async function fetchNewsletterPopup({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<NewsletterPopup | null> {
  const metaobject = await fetchSiteMetaobject(handle, NEWSLETTER_POPUP_TYPE, locale);
  return metaobject ? toNewsletterPopup(metaobject) : null;
}

export async function fetchAgeVerifier({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<AgeVerifier | null> {
  const metaobject = await fetchSiteMetaobject(handle, AGE_VERIFIER_TYPE, locale);
  return metaobject ? toAgeVerifier(metaobject) : null;
}

const GET_MEGA_MENUS_QUERY = gql(
  `#graphql
  query getMegaMenus($type: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    metaobjects(type: $type, first: 20) {
      nodes {
        ...SectionChildMetaobject
      }
    }
  }
`,
  [SECTION_CHILD_METAOBJECT_FRAGMENT],
);

export async function fetchMegaMenus({ locale }: { locale: CommerceLocale }): Promise<MegaMenu[]> {
  const response = await storefront.request(GET_MEGA_MENUS_QUERY, {
    locale,
    variables: { type: MEGA_MENU_TYPE },
  });
  assertStorefrontOk(response, "getMegaMenus");
  return response.data.metaobjects.nodes.flatMap((node) => {
    const megaMenu = toMegaMenu(node);
    return megaMenu ? [megaMenu] : [];
  });
}
