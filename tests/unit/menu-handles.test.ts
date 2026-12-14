import { afterEach, describe, expect, it, vi } from "vitest";

describe("menu handles", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("default to Shopify's main-menu and footer", async () => {
    vi.stubEnv("SHOPIFY_MAIN_MENU_HANDLE", "");
    vi.stubEnv("SHOPIFY_FOOTER_MENU_HANDLE", "");
    vi.stubEnv("SHOPIFY_FOOTER_SETTINGS_HANDLE", "");
    const { shopConfig } = await import("@/lib/config");
    expect(shopConfig.header.menuHandle).toBe("main-menu");
    expect(shopConfig.footer.menuHandle).toBe("footer");
    expect(shopConfig.footer.settingsHandle).toBe("footer");
  });

  it("follow the env vars when set", async () => {
    vi.stubEnv("SHOPIFY_MAIN_MENU_HANDLE", "lite-main-menu");
    vi.stubEnv("SHOPIFY_FOOTER_MENU_HANDLE", "lite-footer");
    vi.stubEnv("SHOPIFY_FOOTER_SETTINGS_HANDLE", "lite-footer");
    const { shopConfig } = await import("@/lib/config");
    expect(shopConfig.header.menuHandle).toBe("lite-main-menu");
    expect(shopConfig.footer.menuHandle).toBe("lite-footer");
    expect(shopConfig.footer.settingsHandle).toBe("lite-footer");
  });
});
