import type { CartLine } from "@/lib/cart/types";
import { formatCount } from "@/lib/content";
import { formatPrice } from "@/lib/money";
import type { Money } from "@/lib/money/types";

/** Buy it now: checks out one line through a cart of its own, leaving the shopper's cart as it was. */
export const BUY_NOW_API_PATH = "/api/cart/buy-now";

export interface FreeShippingProgress {
  /** Amount still needed, in the cart's currency; 0 once the threshold is met. */
  remaining: number;
  /** 0–1 share of the threshold the subtotal covers. */
  share: number;
}

/** Liquid draws the bar only for a threshold above 0; the switch turns it off without losing the amount. */
export function showsFreeShippingBar(freeShipping: {
  amount: number;
  isEnabled: boolean;
}): boolean {
  return freeShipping.isEnabled && freeShipping.amount > 0;
}

// The threshold is configured in one currency; a cart in any other currency gets no bar rather than a guess.
export function getFreeShippingProgress(
  subtotal: { amount: string; currencyCode: string } | undefined,
  threshold: { amount: number; currencyCode: string },
): FreeShippingProgress | null {
  if (!subtotal || subtotal.currencyCode !== threshold.currencyCode || threshold.amount <= 0) {
    return null;
  }
  const amount = Number(subtotal.amount);
  if (!Number.isFinite(amount)) return null;
  return {
    remaining: Math.max(0, threshold.amount - amount),
    share: Math.min(1, Math.max(0, amount / threshold.amount)),
  };
}

/** The cart page's intro under its title, as Liquid's `cart.item_count`. */
export function cartItemCountLabel(count: number): string {
  return formatCount(count, "item");
}

/** How many suggestions the cart drawer shows, as in the Liquid theme. */
/** True for a click that follows a link in this tab, so the drawer should close; new-tab and modified clicks keep it open. */
export function isSameTabLinkClick(
  event: {
    altKey: boolean;
    button: number;
    ctrlKey: boolean;
    defaultPrevented: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  },
  link: {
    /** In a dialog portalled out of the drawer, such as quick shop, whose swatch links select in place. */
    isPortalled: boolean;
    target: string | null;
  } | null,
): boolean {
  if (!link || link.isPortalled || event.defaultPrevented || event.button !== 0) return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  return !link.target || link.target === "_self";
}

/** Where focus goes when the drawer closes: its opener while still on the page, else Base UI's default. */
/** The control focus returns to: the one the caller names, else the focused element unless focus already fell to body. */
export function drawerOpener<T>(
  explicit: T | null | undefined,
  active: T | null,
  body: T | null,
): T | null {
  if (explicit) return explicit;
  return active && active !== body ? active : null;
}

/** The line index to focus after lines leave: the one now in the first removed line's place, else the new last line. */
export function removedLineFocusIndex(previousKeys: string[], keys: string[]): number | null {
  if (keys.length === 0) return null;
  const remaining = new Set(keys);
  const removed = previousKeys.findIndex((key) => !remaining.has(key));
  if (removed === -1) return null;
  return Math.min(removed, keys.length - 1);
}

export function drawerFinalFocus<T extends { isConnected: boolean }>(opener: T | null): T | true {
  return opener?.isConnected ? opener : true;
}

type OrderDiscountAllocation = NonNullable<CartLine["orderDiscountAllocations"]>[number];

export interface OrderDiscount {
  amount: Money;
  title: string;
}

/** Liquid's `cart.cart_level_discount_applications`: order discounts spread over the lines, summed back per discount. */
export function orderDiscounts(
  lines: ReadonlyArray<{
    orderDiscountAllocations?: ReadonlyArray<
      Pick<OrderDiscountAllocation, "discountedAmount" | "targetType"> & {
        code?: string;
        sourceDiscountApplication: Pick<
          OrderDiscountAllocation["sourceDiscountApplication"],
          "targetSelection"
        >;
        title?: string;
      }
    > | null;
  }>,
): OrderDiscount[] {
  const totals = new Map<string, { cents: number; currencyCode: Money["currencyCode"] }>();
  for (const line of lines) {
    for (const allocation of line.orderDiscountAllocations ?? []) {
      // Product discounts target entitled lines; an order discount targets them all.
      if (allocation.sourceDiscountApplication.targetSelection !== "ALL") continue;
      if (allocation.targetType !== "LINE_ITEM") continue;
      const title = allocation.code ?? allocation.title ?? "";
      const cents = Math.round(Number(allocation.discountedAmount.amount) * 100);
      const total = totals.get(title);
      totals.set(title, {
        cents: (total?.cents ?? 0) + cents,
        currencyCode: allocation.discountedAmount.currencyCode,
      });
    }
  }
  return [...totals]
    .filter(([, total]) => total.cents > 0)
    .map(([title, total]) => ({
      amount: { amount: (total.cents / 100).toFixed(2), currencyCode: total.currencyCode },
      title,
    }));
}

// Fields selected by CART_FRAGMENT; optimistic lines may not have them yet.
type PlanCharges = Partial<
  Pick<
    NonNullable<CartLine["sellingPlanAllocation"]>,
    "checkoutChargeAmount" | "priceAdjustments" | "remainingBalanceChargeAmount"
  >
>;

/** What a cart line's selling plan charges today against later, or null when it charges in full per delivery. */
export function planChargeNote(
  allocation: PlanCharges | null | undefined,
  quantity: number,
): string | null {
  // Shopify reports a line's plan charges per unit.
  const line = (money: Money) =>
    formatPrice({
      amount: String(Number(money.amount) * quantity),
      currencyCode: money.currencyCode,
    });
  const now = allocation?.checkoutChargeAmount;
  if (!now) return null;
  const later = allocation.remainingBalanceChargeAmount;
  if (later && Number(later.amount) > 0) return `Pay ${line(now)} today, ${line(later)} later`;
  const adjustment = allocation.priceAdjustments?.[0];
  if (adjustment && Number(adjustment.perDeliveryPrice.amount) < Number(adjustment.price.amount)) {
    return `Prepaid: ${line(now)} today, ${line(adjustment.perDeliveryPrice)} per delivery`;
  }
  return null;
}

/** Whether a note save that started when the newest error was `errorsAtStart` finished without a note or network error. */
export function didNoteSave(
  errorsAtStart: number,
  errorsAt: { network: number; note: number },
): boolean {
  return Math.max(errorsAt.network, errorsAt.note) <= errorsAtStart;
}
