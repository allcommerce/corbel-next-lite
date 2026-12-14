import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

async function loadAdmin() {
  vi.resetModules();
  return import("@/lib/shopify/admin/server");
}

describe("Admin API credentials", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN", "shop.myshopify.com");
    vi.stubEnv("SHOPIFY_ADMIN_ACCESS_TOKEN", "");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("is off without a token or a full client credential pair", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    expect((await loadAdmin()).isAdminApiConfigured()).toBe(false);
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "secret");
    expect((await loadAdmin()).isAdminApiConfigured()).toBe(true);
  });

  it("sends a static token without requesting one", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_ACCESS_TOKEN", "shpat_static");
    fetchMock.mockResolvedValueOnce(json({ data: { ok: true } }));
    const { adminRequest } = await loadAdmin();
    await adminRequest("query { shop { id } }", {}, "probe");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers["X-Shopify-Access-Token"]).toBe("shpat_static");
  });

  it("exchanges client credentials once and reuses the token until it nearly expires", async () => {
    vi.useFakeTimers();
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "secret");
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith("/admin/oauth/access_token")
        ? json({
            access_token: `token-${fetchMock.mock.calls.length}`,
            expires_in: 86_399,
            scope: "",
          })
        : json({ data: { ok: true } }),
    );
    const { adminRequest } = await loadAdmin();

    await adminRequest("query { shop { id } }", {}, "first");
    await adminRequest("query { shop { id } }", {}, "second");
    const tokenCalls = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/admin/oauth/access_token"));
    expect(tokenCalls()).toHaveLength(1);
    const [, init] = tokenCalls()[0];
    expect(String(init.body)).toBe(
      "client_id=id&client_secret=secret&grant_type=client_credentials",
    );
    expect(init.headers["Content-Type"]).toBe("application/x-www-form-urlencoded");

    vi.advanceTimersByTime(86_399_000 - 59_000);
    await adminRequest("query { shop { id } }", {}, "third");
    expect(tokenCalls()).toHaveLength(2);
  });

  it("shares one exchange between concurrent requests and re-exchanges once after a 401", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "secret");
    let exchanges = 0;
    let revoked = false;
    fetchMock.mockImplementation(async (url: string, init: { headers: Record<string, string> }) => {
      if (url.endsWith("/admin/oauth/access_token")) {
        exchanges += 1;
        return json({ access_token: `token-${exchanges}`, expires_in: 86_399, scope: "" });
      }
      if (revoked && init.headers["X-Shopify-Access-Token"] === "token-1") {
        return json({ errors: "Invalid API key or access token" }, 401);
      }
      return json({ data: { ok: true } });
    });
    const { adminRequest } = await loadAdmin();

    await Promise.all([1, 2, 3].map(() => adminRequest("query { shop { id } }", {}, "burst")));
    expect(exchanges).toBe(1);

    revoked = true;
    const results = await Promise.all(
      [1, 2].map(() => adminRequest("query { shop { id } }", {}, "after-revoke")),
    );
    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(exchanges).toBe(2);
  });

  it("fails loudly when Shopify refuses the client credentials", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "wrong");
    fetchMock.mockResolvedValueOnce(json({ error: "shop_not_permitted" }, 400));
    const { adminRequest } = await loadAdmin();
    await expect(adminRequest("query { shop { id } }", {}, "probe")).rejects.toThrow("HTTP 400");
  });
});
