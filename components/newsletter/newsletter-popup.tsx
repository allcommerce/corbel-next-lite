import { getNewsletterPopup } from "@/lib/sections/server";
import { isAdminApiConfigured } from "@/lib/shopify/admin/server";

import { NewsletterPopupDialog } from "./newsletter-popup-dialog";

export const NEWSLETTER_POPUP_HANDLE = "newsletter-popup";

/** Rendered only when the popup is switched on and sign-ups can reach Shopify. */
export async function NewsletterPopup() {
  if (!isAdminApiConfigured()) return null;
  const popup = await getNewsletterPopup({ handle: NEWSLETTER_POPUP_HANDLE });
  return popup ? <NewsletterPopupDialog popup={popup} /> : null;
}
