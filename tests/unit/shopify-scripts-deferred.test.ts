import { readFileSync } from "node:fs";
import { join } from "node:path";

import { getShopifyScriptTags } from "@shopify/hydrogen";
import { describe, expect, it, vi } from "vitest";

import {
  DEFERRED_SCRIPT_IDLE_TIMEOUT_MS,
  injectShopifyScripts,
  runAfterLoadIdle,
  splitDeferredShopifyScripts,
} from "@/lib/analytics/client";

const tags = getShopifyScriptTags({
  analytics: { channel: "headless" },
  consent: { mode: "default-banner" },
  i18n: { country: "VN", language: "EN" },
  shop: { myshopifyDomain: "corbel.myshopify.com", shopId: "123456", storefrontId: "1000" },
  shopifyAnalytics: true,
}).tags;

const src = (tag: { attributes?: { src?: string } }) => tag.attributes?.src;

describe("Shopify scripts on the LCP path", () => {
  it("defers the privacy banner, storefront analytics and perf-kit until after load", () => {
    const { deferred } = splitDeferredShopifyScripts(tags);
    expect(deferred.map(src)).toEqual([
      "https://cdn.shopify.com/shopifycloud/privacy-banner/storefront-banner.js",
      "https://cdn.shopify.com/storefront/analytics/shopify.js",
      "https://cdn.shopify.com/shopifycloud/perf-kit/shopify-perf-kit-spa.min.js?v2",
    ]);
  });

  it("keeps the preconnects, the Shopify global, the analytics bus and standard actions in the page", () => {
    const { eager } = splitDeferredShopifyScripts(tags);
    const ids = eager.flatMap((tag) => (tag.tagName === "script" ? [tag.attributes?.id] : []));
    expect(ids).toEqual([
      "shopify-global-bootstrap",
      "shopify-standard-actions",
      "shopify-analytics-bus",
    ]);
    expect(eager.filter((tag) => tag.tagName === "link")).toHaveLength(3);
    expect(eager.some((tag) => tag.tagName === "script" && tag.attributes?.async === true)).toBe(
      false,
    );
  });

  it("renders no external Shopify script itself, so none starts before hydration", () => {
    const component = readFileSync(
      join(process.cwd(), "components/analytics/shopify-client.tsx"),
      "utf8",
    );
    expect(component).not.toMatch(/<ShopifyScripts\b/);
    expect(component).toContain(
      "runAfterLoadIdle(window, () => injectShopifyScripts(document, deferred))",
    );
  });
});

describe("Hydrogen script descriptors", () => {
  it("give every script an id, which keys the eager render and dedupes deferred injection", () => {
    const all = getShopifyScriptTags({
      account: true,
      analytics: { channel: "headless" },
      consent: { mode: "default-banner" },
      i18n: { country: "VN", language: "EN" },
      inbox: true,
      shop: { myshopifyDomain: "corbel.myshopify.com", shopId: "123456", storefrontId: "1000" },
      shopifyAnalytics: true,
    }).scripts;
    expect(all.length).toBeGreaterThan(5);
    expect(all.filter((script) => !script.attributes?.id)).toEqual([]);
    expect(new Set(all.map((script) => script.attributes?.id)).size).toBe(all.length);
  });
});

describe("runAfterLoadIdle", () => {
  function fakeWindow(readyState: DocumentReadyState) {
    const listeners = new Map<string, () => void>();
    return {
      addEventListener: vi.fn((type: string, listener: () => void) =>
        listeners.set(type, listener),
      ),
      cancelIdleCallback: vi.fn(),
      clearTimeout: vi.fn(),
      document: { readyState },
      fireLoad: () => listeners.get("load")?.(),
      removeEventListener: vi.fn(),
      requestIdleCallback: vi.fn((callback: () => void) => {
        callback();
        return 7;
      }),
      setTimeout: vi.fn(),
    };
  }

  it("waits for the load event, then for an idle period with a deadline", () => {
    const win = fakeWindow("interactive");
    const callback = vi.fn();
    runAfterLoadIdle(win as never, callback);
    expect(callback).not.toHaveBeenCalled();
    win.fireLoad();
    expect(win.requestIdleCallback).toHaveBeenCalledWith(callback, {
      timeout: DEFERRED_SCRIPT_IDLE_TIMEOUT_MS,
    });
    expect(callback).toHaveBeenCalledOnce();
  });

  it("schedules straight away when the page has already loaded", () => {
    const win = fakeWindow("complete");
    const callback = vi.fn();
    runAfterLoadIdle(win as never, callback);
    expect(win.addEventListener).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledOnce();
  });

  it("falls back to a timeout without requestIdleCallback, and cancels on unmount", () => {
    const win = { ...fakeWindow("complete"), requestIdleCallback: undefined };
    win.setTimeout.mockReturnValue(3);
    const cancel = runAfterLoadIdle(win as never, vi.fn());
    expect(win.setTimeout).toHaveBeenCalledOnce();
    cancel();
    expect(win.removeEventListener).toHaveBeenCalledWith("load", expect.any(Function));
    expect(win.clearTimeout).toHaveBeenCalledWith(3);
  });
});

describe("injectShopifyScripts", () => {
  it("appends executing script elements with Shopify's attributes, once per id", () => {
    const appended: { attributes: Record<string, string> }[] = [];
    const doc = {
      createElement: () => {
        const element = { attributes: {} as Record<string, string> };
        return {
          ...element,
          setAttribute: (name: string, value: string) => (element.attributes[name] = value),
          element,
        };
      },
      getElementById: (id: string) =>
        appended.some((script) => script.attributes.id === id) ? {} : null,
      head: {
        append: (script: { element: { attributes: Record<string, string> } }) =>
          appended.push(script.element),
      },
    };
    const { deferred } = splitDeferredShopifyScripts(tags);
    injectShopifyScripts(doc as never, deferred);
    injectShopifyScripts(doc as never, deferred);
    expect(appended).toHaveLength(3);
    expect(appended[0].attributes).toEqual({
      async: "",
      crossorigin: "anonymous",
      id: "shopify-consent",
      src: "https://cdn.shopify.com/shopifycloud/privacy-banner/storefront-banner.js",
    });
    expect(appended[2].attributes["data-shop-id"]).toBe("123456");
  });
});
