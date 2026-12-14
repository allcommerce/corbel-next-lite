import { beforeEach, describe, expect, it, vi } from "vitest";

const adminRequest = vi.fn();
vi.mock("@/lib/shopify/admin/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/shopify/admin/server")>()),
  adminRequest: (...args: unknown[]) => adminRequest(...args),
}));

const { subscribeToNewsletter } = await import("@/lib/shopify/operations/newsletter/server");

describe("subscribeToNewsletter", () => {
  beforeEach(() => adminRequest.mockReset());

  it("never changes an existing customer's consent", async () => {
    adminRequest.mockResolvedValueOnce({
      customers: { nodes: [{ id: "gid://shopify/Customer/1" }] },
    });
    await subscribeToNewsletter("opted-out@example.com");
    expect(adminRequest).toHaveBeenCalledTimes(1);
    expect(adminRequest.mock.calls[0][2]).toBe("findCustomer");
  });

  it("creates a subscribed customer for a new email", async () => {
    adminRequest
      .mockResolvedValueOnce({ customers: { nodes: [] } })
      .mockResolvedValueOnce({ customerCreate: { userErrors: [] } });
    await subscribeToNewsletter("new@example.com");
    const [, variables, operation] = adminRequest.mock.calls[1];
    expect(operation).toBe("customerCreate");
    expect(variables).toMatchObject({
      input: {
        email: "new@example.com",
        emailMarketingConsent: { marketingState: "SUBSCRIBED" },
        tags: ["newsletter"],
      },
    });
  });

  it("surfaces Shopify user errors", async () => {
    adminRequest
      .mockResolvedValueOnce({ customers: { nodes: [] } })
      .mockResolvedValueOnce({ customerCreate: { userErrors: [{ message: "Email is invalid" }] } });
    await expect(subscribeToNewsletter("x@y.z")).rejects.toThrow("Email is invalid");
  });

  it("fails loudly when the Admin response no longer has the fields it reads", async () => {
    adminRequest.mockResolvedValueOnce({ customers: null });
    await expect(subscribeToNewsletter("x@y.z")).rejects.toThrow("unexpected response");
    adminRequest
      .mockResolvedValueOnce({ customers: { nodes: [] } })
      .mockResolvedValueOnce({ customerCreate: null });
    await expect(subscribeToNewsletter("x@y.z")).rejects.toThrow("unexpected response");
  });
});
