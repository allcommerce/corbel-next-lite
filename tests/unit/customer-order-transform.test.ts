import { describe, expect, it } from "vitest";

import { transformOrder } from "@/lib/shopify/transforms/customer";
import type { ShopifyOrder } from "@/lib/shopify/transforms/customer/types";

const usd = (amount: string) => ({ amount, currencyCode: "USD" });

function lineItem(overrides: Record<string, unknown> = {}) {
  return {
    giftCard: false,
    id: "gid://shopify/LineItem/1",
    image: null,
    quantity: 2,
    sellingPlan: null,
    title: "Oak Coffee Table",
    totalDiscount: usd("0.0"),
    totalPrice: usd("1960.0"),
    totalPriceBeforeDiscounts: usd("1960.0"),
    variantId: "gid://shopify/ProductVariant/11",
    variantTitle: "Natural",
    ...overrides,
  };
}

function order(overrides: Record<string, unknown> = {}): ShopifyOrder {
  return {
    discountInformation: { allOrderLevelAppliedDiscounts: [], totalDiscounts: usd("0.0") },
    financialStatus: "PAID",
    fulfillmentStatus: "FULFILLED",
    fulfillments: { nodes: [] },
    id: "gid://shopify/Order/1",
    lineItems: { nodes: [lineItem()] },
    name: "#1001",
    number: 1001,
    processedAt: "2026-12-01T10:00:00Z",
    shippingAddress: null,
    statusPageUrl: "https://shop.example.com/orders/1",
    subtotal: usd("1960.0"),
    subtotalBeforeDiscounts: usd("1960.0"),
    totalPrice: usd("1960.0"),
    totalRefunded: usd("0.0"),
    totalShipping: usd("0.0"),
    totalTax: null,
    ...overrides,
  } as unknown as ShopifyOrder;
}

function fulfillment(trackingInformation: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    createdAt: "2026-12-02T10:00:00Z",
    id: "gid://shopify/Fulfillment/1",
    trackingInformation,
    ...overrides,
  };
}

describe("transformOrder", () => {
  it("drops zero-value order discounts and keeps titled savings", () => {
    const result = transformOrder(
      order({
        discountInformation: {
          allOrderLevelAppliedDiscounts: [
            { discountValue: usd("0.0"), title: "Free gift" },
            { discountValue: usd("50.0"), title: "  WELCOME10  " },
            { discountValue: usd("5.0"), title: "   " },
            { discountValue: null, title: "Broken" },
          ],
          totalDiscounts: usd("55.0"),
        },
      }),
    );
    expect(result.discounts).toEqual([
      { amount: usd("50.0"), title: "WELCOME10" },
      { amount: usd("5.0"), title: null },
    ]);
    expect(result.totalDiscounts).toEqual(usd("55.0"));
  });

  it("treats amounts that round to zero minor units as no discount or refund", () => {
    const result = transformOrder(
      order({
        discountInformation: {
          allOrderLevelAppliedDiscounts: [{ discountValue: usd("0.004"), title: "Rounding" }],
          totalDiscounts: usd("0.004"),
        },
        lineItems: { nodes: [lineItem({ totalDiscount: { amount: "0.4", currencyCode: "JPY" } })] },
        totalRefunded: { amount: "0.4", currencyCode: "JPY" },
      }),
    );
    expect(result.discounts).toEqual([]);
    expect(result.totalDiscounts).toBeNull();
    expect(result.totalRefunded).toBeNull();
    expect(result.lineItems[0].totalDiscount).toBeNull();
  });

  it("keeps a one-minor-unit refund and line discount", () => {
    const result = transformOrder(
      order({
        lineItems: { nodes: [lineItem({ totalDiscount: { amount: "1", currencyCode: "JPY" } })] },
        totalRefunded: usd("0.01"),
      }),
    );
    expect(result.totalRefunded).toEqual(usd("0.01"));
    expect(result.lineItems[0].totalDiscount).toEqual({ amount: "1", currencyCode: "JPY" });
  });

  it("maps a fulfillment with no optional fields to nulls and no tracking rows", () => {
    const [shipment] = transformOrder(
      order({
        fulfillments: { nodes: [fulfillment([{ company: " ", number: null, url: null }])] },
      }),
    ).fulfillments;
    expect(shipment).toEqual({
      createdAt: "2026-12-02T10:00:00Z",
      estimatedDeliveryAt: null,
      id: "gid://shopify/Fulfillment/1",
      latestShipmentStatus: null,
      status: null,
      trackingInformation: [],
    });
  });

  it("keeps only http and https tracking links", () => {
    const [shipment] = transformOrder(
      order({
        fulfillments: {
          nodes: [
            fulfillment(
              [
                { company: " UPS ", number: " 1Z999 ", url: "https://ups.example/track?n=1Z999" },
                { company: "Local", number: "42", url: "http://post.example/42" },
                { company: "Evil", number: "1", url: "javascript:alert(1)" },
                { company: null, number: "2", url: "data:text/html,<script>alert(1)</script>" },
                { company: null, number: "3", url: "not a url" },
                { company: null, number: null, url: "vbscript:msgbox(1)" },
              ],
              {
                estimatedDeliveryAt: "2026-12-05T10:00:00Z",
                latestShipmentStatus: "IN_TRANSIT",
                status: "SUCCESS",
              },
            ),
          ],
        },
      }),
    ).fulfillments;
    expect(shipment.trackingInformation).toEqual([
      { company: "UPS", number: "1Z999", url: "https://ups.example/track?n=1Z999" },
      { company: "Local", number: "42", url: "http://post.example/42" },
      { company: "Evil", number: "1", url: null },
      { company: null, number: "2", url: null },
      { company: null, number: "3", url: null },
    ]);
    expect(shipment.latestShipmentStatus).toBe("IN_TRANSIT");
    expect(shipment.estimatedDeliveryAt).toBe("2026-12-05T10:00:00Z");
  });

  it("carries the fields Buy again needs, null when Shopify omits them", () => {
    const result = transformOrder(
      order({
        lineItems: {
          nodes: [
            lineItem({
              sellingPlan: { name: "Every month", sellingPlanId: "gid://shopify/SellingPlan/7" },
            }),
            lineItem({
              id: "gid://shopify/LineItem/2",
              sellingPlan: null,
              variantId: null,
              variantTitle: null,
            }),
          ],
        },
      }),
    );
    const [subscribed, removed] = result.lineItems;
    expect(subscribed).toMatchObject({
      quantity: 2,
      sellingPlanId: "gid://shopify/SellingPlan/7",
      sellingPlanName: "Every month",
      variantId: "gid://shopify/ProductVariant/11",
    });
    expect(removed).toMatchObject({
      sellingPlanId: null,
      sellingPlanName: null,
      variantId: null,
      variantTitle: null,
    });
  });
});
