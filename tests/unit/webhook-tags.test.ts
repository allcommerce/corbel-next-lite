import crypto from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag }));

const SECRET = "test-secret";
process.env.SHOPIFY_WEBHOOK_SECRET = SECRET;
const { POST } = await import("@/app/api/webhooks/shopify/route");

function signed(topic: string, payload: object): Request {
  const body = JSON.stringify(payload);
  const hmac = crypto.createHmac("sha256", SECRET).update(body, "utf8").digest("base64");
  return new Request("https://example.com/api/webhooks/shopify", {
    body,
    headers: { "x-shopify-hmac-sha256": hmac, "x-shopify-topic": topic },
    method: "POST",
  });
}

describe("Shopify webhook tags", () => {
  beforeEach(() => revalidateTag.mockClear());

  it("refreshes the menu when a collection changes, since the menu shows collection images", async () => {
    const response = await POST(signed("collections/update", { handle: "seating", id: 42 }));
    const { tagsInvalidated } = await response.json();
    expect(tagsInvalidated).toEqual(["menus", "collection-handle-seating", "collection-42"]);
  });

  it("refreshes a product's by-handle reads, which section pages embed, on an update", async () => {
    const response = await POST(
      signed("products/update", {
        admin_graphql_api_id: "gid://shopify/Product/7",
        handle: "velvet-curve-sofa",
      }),
    );
    const { tagsInvalidated } = await response.json();
    expect(tagsInvalidated).toEqual([
      "product-handle-velvet-curve-sofa",
      "product-7",
      "product-card-7",
      "recommendations-7",
    ]);
  });
});
