import { beforeEach, describe, expect, it, vi } from "vitest";

const subscribe = vi.fn();
let configured = true;

vi.mock("@/lib/shopify/operations/newsletter/server", () => ({
  subscribeToNewsletter: (email: string) => subscribe(email),
}));
vi.mock("@/lib/shopify/admin/server", () => ({ isAdminApiConfigured: () => configured }));

const { subscribeNewsletterAction } = await import("@/lib/newsletter/action");

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("subscribeNewsletterAction", () => {
  beforeEach(() => {
    subscribe.mockReset();
    configured = true;
  });

  it("subscribes a normalised email", async () => {
    const state = await subscribeNewsletterAction(
      { status: "idle" },
      form({ company: "", email: "  Ana@Example.COM " }),
    );
    expect(state).toEqual({ status: "subscribed" });
    expect(subscribe).toHaveBeenCalledWith("ana@example.com");
  });

  it("rejects bad emails and filled honeypots without calling Shopify", async () => {
    for (const fields of [
      { company: "", email: "not-an-email" },
      { company: "Acme", email: "bot@example.com" },
    ]) {
      const state = await subscribeNewsletterAction({ status: "idle" }, form(fields));
      expect(state.status).toBe("error");
    }
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("reports Shopify failures and a missing Admin token as errors", async () => {
    subscribe.mockRejectedValueOnce(new Error("Email has already been taken"));
    expect(
      (await subscribeNewsletterAction({ status: "idle" }, form({ email: "a@b.co" }))).status,
    ).toBe("error");
    configured = false;
    expect(
      (await subscribeNewsletterAction({ status: "idle" }, form({ email: "a@b.co" }))).status,
    ).toBe("error");
  });
});
