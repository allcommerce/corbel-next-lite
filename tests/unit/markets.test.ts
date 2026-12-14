import { readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { shopConfig } from "@/lib/config";
import { defaultLocale, getCommerceLocale, isEnabledLocale, locales } from "@/lib/i18n";
import { isStorefrontRoute, localizePath, MISSING_PATH, routeLocale } from "@/lib/i18n/request";
import { isMissingProduct } from "@/lib/product/request";

describe("isEnabledLocale", () => {
  it("accepts only the one locale derived from shopConfig.localization", () => {
    expect(defaultLocale).toBe("en-US");
    expect(locales).toEqual(["en-US"]);
    expect(isEnabledLocale("en-US")).toBe(true);
    for (const value of [
      "en-CA",
      "en-us",
      "EN-US",
      "en",
      "fr-US",
      "US-EN",
      "",
      undefined,
      null,
      1,
    ]) {
      expect(isEnabledLocale(value)).toBe(false);
    }
  });
});

describe("getCommerceLocale", () => {
  it("is Shopify's country and language from shopConfig, with no currency", () => {
    expect(getCommerceLocale()).toEqual({
      country: shopConfig.localization.country,
      language: shopConfig.localization.language,
    });
    expect(getCommerceLocale()).toEqual({ country: "US", language: "EN" });
  });
});

describe("routeLocale", () => {
  const url = (pathname: string, search = "") => ({ pathname, search });

  it("rewrites clean public paths to the locale segment, keeping the query", () => {
    expect(routeLocale(url("/products/oak-chair", "?variant=1"), "en-US")).toEqual({
      pathname: "/en-US/products/oak-chair?variant=1",
      type: "rewrite",
    });
    expect(routeLocale(url("/"), "en-US")).toEqual({ pathname: "/en-US", type: "rewrite" });
    expect(routeLocale(url("/collections/all", "?sort=price-asc"), "en-US")).toEqual({
      pathname: "/en-US/collections/all?sort=price-asc",
      type: "rewrite",
    });
  });

  it("redirects a typed locale prefix to the clean public path", () => {
    expect(routeLocale(url("/en-US/products/x"), "en-US")).toEqual({
      location: "/products/x",
      type: "redirect",
    });
    expect(routeLocale(url("/en-US/collections/all", "?page=2"), "en-US")).toEqual({
      location: "/collections/all?page=2",
      type: "redirect",
    });
    expect(routeLocale(url("/en-US"), "en-US")).toEqual({ location: "/", type: "redirect" });
  });

  it("never redirects a prefixed path off-site", () => {
    for (const pathname of ["/en-US//evil.com", "/en-US/\\evil.com", "/en-US///\\/evil.com"]) {
      const route = routeLocale(url(pathname, "?x=1"), "en-US");
      expect(route.type).toBe("redirect");
      const location = route.type === "redirect" ? route.location : "";
      expect(location).toBe("/evil.com?x=1");
      expect(new URL(location, "https://shop.test").origin).toBe("https://shop.test");
    }
    const encoded = routeLocale(url("/en-US/%2F%2Fevil.com"), "en-US");
    const location = encoded.type === "redirect" ? encoded.location : "";
    expect(location).toBe("/%2F%2Fevil.com");
    expect(new URL(location, "https://shop.test").origin).toBe("https://shop.test");
  });

  it("leaves app Route Handlers under /api untouched", () => {
    for (const pathname of ["/api", "/api/revalidate", "/api/cart", "/api/agent/session"]) {
      expect(routeLocale(url(pathname), "en-US")).toEqual({ type: "unlocalized" });
    }
  });

  it("treats look-alike segments as public paths", () => {
    expect(routeLocale(url("/apiary"), "en-US")).toEqual({
      pathname: "/en-US/apiary",
      type: "rewrite",
    });
    expect(routeLocale(url("/en-CA/products/x"), "en-US")).toEqual({
      pathname: "/en-US/en-CA/products/x",
      type: "rewrite",
    });
  });
});

describe("hard 404 before the locale rewrite", () => {
  it("detects a missing product on the public path and lands on the not-found route", async () => {
    const storefront = {
      graphql: async () => ({ data: { product: null }, headers: new Headers() }),
    };
    const request = new Request("https://shop.test/products/markets-missing");
    // oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the existence lookup.
    expect(await isMissingProduct(request, storefront as any)).toBe(true);
    expect(localizePath("en-US", MISSING_PATH)).toBe("/en-US/_missing");
  });
});

describe("isStorefrontRoute", () => {
  function pagePaths(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === "[...missing]" ? [] : pagePaths(path);
      return entry.name === "page.tsx" ? [path] : [];
    });
  }

  it("matches a sample URL for every localized page, so unknown paths can answer 404", () => {
    const root = join(process.cwd(), "app", "[locale]");
    const samples = pagePaths(root).map((file) => {
      const segments = relative(root, file).split(/[\\/]/).slice(0, -1);
      const path = segments
        .filter((segment) => !/^\(.*\)$/.test(segment))
        .map((segment) => (segment.startsWith("[") ? "sample-handle" : segment));
      return `/${path.join("/")}`;
    });
    expect(samples.length).toBeGreaterThan(15);
    for (const sample of samples)
      expect([sample, isStorefrontRoute(sample)]).toEqual([sample, true]);
  });

  it("rejects paths no localized page serves", () => {
    for (const path of [
      "/no-such-route",
      "/products",
      "/products/a/b",
      "/pages",
      "/collections/a/b",
      "/account/unknown",
      "/blogs/news/a/b",
      "/_missing",
    ]) {
      expect([path, isStorefrontRoute(path)]).toEqual([path, false]);
    }
  });
});
