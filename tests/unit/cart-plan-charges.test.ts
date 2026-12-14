import { describe, expect, it } from "vitest";

import { didNoteSave, planChargeNote } from "@/lib/cart";

const usd = (amount: string) => ({ amount, currencyCode: "USD" as const });

describe("planChargeNote", () => {
  it("splits a deposit plan into today's and the later charge for the whole line", () => {
    const preorder = {
      checkoutChargeAmount: usd("8.0"),
      priceAdjustments: [{ perDeliveryPrice: usd("40.0"), price: usd("40.0") }],
      remainingBalanceChargeAmount: usd("32.0"),
    };
    expect(planChargeNote(preorder, 1)).toBe("Pay $8.00 today, $32.00 later");
    expect(planChargeNote(preorder, 3)).toBe("Pay $24.00 today, $96.00 later");
  });

  it("states what a prepaid plan charges today and per delivery", () => {
    const prepaid = {
      checkoutChargeAmount: usd("306.0"),
      priceAdjustments: [{ perDeliveryPrice: usd("51.0"), price: usd("306.0") }],
      remainingBalanceChargeAmount: usd("0.0"),
    };
    expect(planChargeNote(prepaid, 2)).toBe("Prepaid: $612.00 today, $102.00 per delivery");
  });

  it("says nothing for a plan charged in full per delivery", () => {
    const monthly = {
      checkoutChargeAmount: usd("54.0"),
      priceAdjustments: [{ perDeliveryPrice: usd("54.0"), price: usd("54.0") }],
      remainingBalanceChargeAmount: usd("0.0"),
    };
    expect(planChargeNote(monthly, 2)).toBeNull();
  });

  it("says nothing for an optimistic line, which carries only the plan ID", () => {
    expect(planChargeNote({}, 1)).toBeNull();
    expect(planChargeNote(null, 1)).toBeNull();
  });
});

describe("didNoteSave", () => {
  it("confirms a save that recorded no note or network error while in flight", () => {
    expect(didNoteSave(0, { network: 0, note: 0 })).toBe(true);
    expect(didNoteSave(1_000, { network: 900, note: 1_000 })).toBe(true);
  });

  it("stays quiet when the save recorded an error", () => {
    expect(didNoteSave(1_000, { network: 0, note: 1_500 })).toBe(false);
    expect(didNoteSave(1_000, { network: 1_200, note: 0 })).toBe(false);
  });
});
