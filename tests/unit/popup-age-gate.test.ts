import { describe, expect, it } from "vitest";

import { hasScrolledPast, isPopupDismissed, popupDismissedUntil } from "@/lib/newsletter/popup";
import {
  AGE_VERIFIER_TYPE,
  NEWSLETTER_POPUP_TYPE,
  toAgeVerifier,
  toNewsletterPopup,
} from "@/lib/shopify/transforms/sections";
import type { ShopifySectionChildMetaobject } from "@/lib/shopify/transforms/sections/types";

const entry = (type: string, fields: Record<string, string>): ShopifySectionChildMetaobject => ({
  fields: Object.entries(fields).map(([key, value]) => ({ key, reference: null, value })),
  handle: type,
  id: `gid://shopify/Metaobject/${type}`,
  type,
});

describe("newsletter popup", () => {
  it("stays closed until the dismissal expires", () => {
    const now = Date.UTC(2026, 11, 1);
    const stored = popupDismissedUntil(now, 30);
    expect(isPopupDismissed(stored, now + 29 * 86_400_000)).toBe(true);
    expect(isPopupDismissed(stored, now + 31 * 86_400_000)).toBe(false);
    expect(isPopupDismissed(null, now)).toBe(false);
    expect(isPopupDismissed("garbage", now)).toBe(false);
  });

  it("measures scroll depth against the scrollable height", () => {
    const page = { documentHeight: 3000, viewportHeight: 1000 };
    expect(hasScrolledPast(50, { ...page, scrollY: 999 })).toBe(false);
    expect(hasScrolledPast(50, { ...page, scrollY: 1000 })).toBe(true);
    expect(hasScrolledPast(50, { documentHeight: 800, scrollY: 0, viewportHeight: 1000 })).toBe(
      true,
    );
  });

  it("maps settings with clamped numbers and is off unless enabled", () => {
    expect(toNewsletterPopup(entry(NEWSLETTER_POPUP_TYPE, { heading: "Hi" }))).toBeNull();
    expect(
      toNewsletterPopup(
        entry(NEWSLETTER_POPUP_TYPE, {
          delay_seconds: "999",
          enabled: "true",
          heading: "Join the studio list",
          trigger: "sideways",
        }),
      ),
    ).toMatchObject({
      delaySeconds: 60,
      dismissDays: 30,
      heading: "Join the studio list",
      trigger: "delay",
    });
  });
});

describe("age verifier", () => {
  it("is off unless enabled and falls back to default copy", () => {
    expect(toAgeVerifier(entry(AGE_VERIFIER_TYPE, {}))).toBeNull();
    expect(toAgeVerifier(entry(AGE_VERIFIER_TYPE, { enabled: "true" }))).toMatchObject({
      confirmLabel: "I am of legal age",
      heading: "Confirm your age",
      scheme: "scheme-1",
    });
  });
});
