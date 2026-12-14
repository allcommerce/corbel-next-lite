import type { PaymentMethod, PaymentMethodId } from "@/lib/payments/types";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  "american-express": "American Express",
  "apple-pay": "Apple Pay",
  "diners-club": "Diners Club",
  discover: "Discover",
  "google-pay": "Google Pay",
  jcb: "JCB",
  mastercard: "Mastercard",
  paypal: "PayPal",
  "shop-pay": "Shop Pay",
  visa: "Visa",
};

// What Liquid's shop.enabled_payment_types returns for a store whose gateway reports no card brands
// (development stores, stores in countries without Shopify Payments), so the footer reads as Liquid's.
const SHOPIFY_DEFAULT_PAYMENT_METHODS: readonly PaymentMethodId[] = [
  "visa",
  "mastercard",
  "american-express",
  "paypal",
  "diners-club",
  "discover",
];

export function paymentMethodsOrShopifyDefault(methods: readonly PaymentMethod[]): PaymentMethod[] {
  if (methods.length > 0) return [...methods];
  return SHOPIFY_DEFAULT_PAYMENT_METHODS.map((id) => ({ id, label: PAYMENT_METHOD_LABELS[id] }));
}
