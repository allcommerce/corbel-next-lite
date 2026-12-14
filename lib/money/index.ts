import { formatMoney } from "@shopify/hydrogen";

import { shopConfig } from "@/lib/config";
import type { Money } from "@/lib/money/types";

export function formatCurrencySymbol(
  currencyCode: string,
  locale: string = shopConfig.localization.locale,
): string {
  return formatMoney({ amount: "0", currencyCode }, { locale }).currencySymbol;
}

export function formatPrice(money: Money, locale: string = shopConfig.localization.locale): string {
  return formatMoney(money, { locale }).localizedString;
}

/** Liquid's `money_without_trailing_zeros`: "$100" for a whole amount, "$12.50" otherwise. */
export function formatPriceWithoutTrailingZeros(
  money: Money,
  locale: string = shopConfig.localization.locale,
): string {
  return formatMoney(money, { locale }).withoutTrailingZeros;
}

// Shopify minor units follow each currency's ISO 4217 exponent, which Intl reports.
function currencyDigits(currencyCode: string): number {
  return (
    new Intl.NumberFormat("en", { currency: currencyCode, style: "currency" }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

export function fromMinorUnits(amount: number, currencyCode: string): Money {
  const digits = currencyDigits(currencyCode);
  return { amount: (amount / 10 ** digits).toFixed(digits), currencyCode };
}

export function toMinorUnits(amount: number, currencyCode: string): number {
  return Math.round(amount * 10 ** currencyDigits(currencyCode));
}

/** Exact sum in the currency's minor units; null for an empty list or mixed currencies. */
export function sumMoney(prices: readonly Money[]): Money | null {
  const currencyCode = prices[0]?.currencyCode;
  if (!currencyCode || prices.some((price) => price.currencyCode !== currencyCode)) return null;
  const total = prices.reduce(
    (sum, price) => sum + toMinorUnits(Number(price.amount), currencyCode),
    0,
  );
  return fromMinorUnits(total, currencyCode);
}
