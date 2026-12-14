import { describe, expect, it } from "vitest";

import { giftWrapKey, orderNoteKey } from "@/components/cart/cart-extras";

describe("cart extras keys", () => {
  it("differ for an empty cart, so React sees two distinct siblings", () => {
    expect(giftWrapKey({ attributes: [] })).not.toBe(orderNoteKey({ note: "" }));
    expect(giftWrapKey({ attributes: [] })).not.toBe(orderNoteKey({ note: null }));
  });

  it("differ when the note reads like the attribute string", () => {
    const attributes = [{ key: "Gift wrap", value: "Yes" }];
    expect(giftWrapKey({ attributes })).not.toBe(orderNoteKey({ note: "Gift wrap=Yes" }));
  });

  it("change when the confirmed values change", () => {
    expect(giftWrapKey({ attributes: [] })).not.toBe(
      giftWrapKey({ attributes: [{ key: "Gift wrap", value: "Yes" }] }),
    );
    expect(orderNoteKey({ note: "" })).not.toBe(orderNoteKey({ note: "Leave at door" }));
  });
});
