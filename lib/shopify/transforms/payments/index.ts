import type { PaymentMethod } from "@/lib/payments/types";
import type { PAYMENT_SETTINGS_FRAGMENT } from "@/lib/shopify/fragments/payments";
import type { ResultOf } from "@/lib/shopify/types";

type ShopifyPaymentSettings = ResultOf<typeof PAYMENT_SETTINGS_FRAGMENT>;
type ShopifyCardBrand = ShopifyPaymentSettings["acceptedCardBrands"][number];
type ShopifyDigitalWallet = ShopifyPaymentSettings["supportedDigitalWallets"][number];

const CARD_BRANDS: Record<ShopifyCardBrand, PaymentMethod> = {
  AMERICAN_EXPRESS: { id: "american-express", label: "American Express" },
  DINERS_CLUB: { id: "diners-club", label: "Diners Club" },
  DISCOVER: { id: "discover", label: "Discover" },
  JCB: { id: "jcb", label: "JCB" },
  MASTERCARD: { id: "mastercard", label: "Mastercard" },
  VISA: { id: "visa", label: "Visa" },
};

// Android Pay is Google Pay's former name; both enum values render one Google Pay mark.
const DIGITAL_WALLETS: Record<ShopifyDigitalWallet, PaymentMethod> = {
  ANDROID_PAY: { id: "google-pay", label: "Google Pay" },
  APPLE_PAY: { id: "apple-pay", label: "Apple Pay" },
  GOOGLE_PAY: { id: "google-pay", label: "Google Pay" },
  SHOPIFY_PAY: { id: "shop-pay", label: "Shop Pay" },
};

// Enum values added to the API after this build have no mark and are skipped.
export function transformPaymentMethods(
  settings: Pick<ShopifyPaymentSettings, "acceptedCardBrands" | "supportedDigitalWallets">,
): PaymentMethod[] {
  const methods = [
    ...settings.acceptedCardBrands.map((brand) => CARD_BRANDS[brand]),
    ...settings.supportedDigitalWallets.map((wallet) => DIGITAL_WALLETS[wallet]),
  ];
  return methods.filter(
    (method, index): method is PaymentMethod =>
      method !== undefined && methods.findIndex((other) => other?.id === method.id) === index,
  );
}
