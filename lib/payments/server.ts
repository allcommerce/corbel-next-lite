import { cacheLife, cacheTag } from "next/cache";

import type { CommerceLocale } from "@/lib/config/types";
import type { PaymentMethod } from "@/lib/payments/types";
import { fetchPaymentMethods } from "@/lib/shopify/operations/payments/server";

// Shopify sends no webhook when payment settings change, so the list refreshes daily.
export async function getPaymentMethods(params: {
  locale: CommerceLocale;
}): Promise<PaymentMethod[]> {
  "use cache: remote";
  cacheLife("days");
  cacheTag("payment-settings");

  return fetchPaymentMethods(params);
}
