import { describe, expect, it } from "vitest";

import { transformPaymentMethods } from "@/lib/shopify/transforms/payments";

type Settings = Parameters<typeof transformPaymentMethods>[0];

describe("transformPaymentMethods", () => {
  it("lists card brands in Shopify's order, then wallets", () => {
    expect(
      transformPaymentMethods({
        acceptedCardBrands: ["VISA", "MASTERCARD", "AMERICAN_EXPRESS"],
        supportedDigitalWallets: ["SHOPIFY_PAY", "APPLE_PAY"],
      }).map((method) => method.id),
    ).toEqual(["visa", "mastercard", "american-express", "shop-pay", "apple-pay"]);
  });

  it("labels each mark for screen readers", () => {
    expect(
      transformPaymentMethods({ acceptedCardBrands: ["DINERS_CLUB"], supportedDigitalWallets: [] }),
    ).toEqual([{ id: "diners-club", label: "Diners Club" }]);
  });

  it("shows one Google Pay mark for Android Pay and Google Pay", () => {
    expect(
      transformPaymentMethods({
        acceptedCardBrands: [],
        supportedDigitalWallets: ["ANDROID_PAY", "GOOGLE_PAY"],
      }),
    ).toEqual([{ id: "google-pay", label: "Google Pay" }]);
  });

  it("skips enum values it has no mark for", () => {
    expect(
      transformPaymentMethods({
        acceptedCardBrands: ["VISA", "UNION_PAY"],
        supportedDigitalWallets: ["META_PAY"],
      } as unknown as Settings),
    ).toEqual([{ id: "visa", label: "Visa" }]);
  });

  it("returns nothing for a store without payment settings filled in", () => {
    expect(
      transformPaymentMethods({ acceptedCardBrands: [], supportedDigitalWallets: [] }),
    ).toEqual([]);
  });
});
