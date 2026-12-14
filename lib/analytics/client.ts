"use client";

import {
  AnalyticsEvent,
  type ShopifyScriptTagDescriptor,
  type StorefrontAnalytics,
  type StorefrontAnalyticsDestination,
} from "@shopify/hydrogen";

export { AnalyticsEvent };

type ShopifyScriptDescriptor = Extract<ShopifyScriptTagDescriptor, { tagName: "script" }>;

export const DEFERRED_SCRIPT_IDLE_TIMEOUT_MS = 3000;

/** Async external scripts (privacy banner, analytics, perf-kit) have no ordering contract, so they can start after load. */
export function splitDeferredShopifyScripts(tags: readonly ShopifyScriptTagDescriptor[]): {
  deferred: ShopifyScriptDescriptor[];
  eager: ShopifyScriptTagDescriptor[];
} {
  const deferred: ShopifyScriptDescriptor[] = [];
  const eager: ShopifyScriptTagDescriptor[] = [];
  for (const tag of tags) {
    if (tag.tagName === "script" && tag.attributes?.async === true && tag.attributes.src) {
      deferred.push(tag);
    } else {
      eager.push(tag);
    }
  }
  return { deferred, eager };
}

export function injectShopifyScripts(doc: Document, scripts: readonly ShopifyScriptDescriptor[]) {
  for (const { attributes = {} } of scripts) {
    if (attributes.id && doc.getElementById(attributes.id)) continue;
    const script = doc.createElement("script");
    for (const [name, value] of Object.entries(attributes)) {
      if (value === false || value === undefined) continue;
      script.setAttribute(name, value === true ? "" : String(value));
    }
    doc.head.append(script);
  }
}

type IdleWindow = Pick<
  Window,
  "addEventListener" | "removeEventListener" | "setTimeout" | "clearTimeout"
> & {
  cancelIdleCallback?: Window["cancelIdleCallback"];
  document: Pick<Document, "readyState">;
  requestIdleCallback?: Window["requestIdleCallback"];
};

/** Runs `callback` once the page has loaded and the main thread is idle; returns a cancel function. */
export function runAfterLoadIdle(win: IdleWindow, callback: () => void): () => void {
  let idleHandle: number | undefined;
  let timeoutHandle: ReturnType<Window["setTimeout"]> | undefined;
  const schedule = () => {
    if (win.requestIdleCallback) {
      idleHandle = win.requestIdleCallback(callback, { timeout: DEFERRED_SCRIPT_IDLE_TIMEOUT_MS });
    } else {
      timeoutHandle = win.setTimeout(callback, 1);
    }
  };
  if (win.document.readyState === "complete") schedule();
  else win.addEventListener("load", schedule, { once: true });
  return () => {
    win.removeEventListener("load", schedule);
    if (idleHandle !== undefined) win.cancelIdleCallback?.(idleHandle);
    if (timeoutHandle !== undefined) win.clearTimeout(timeoutHandle);
  };
}

let analytics: StorefrontAnalytics | null = null;

export function addAnalyticsDestination(destination: StorefrontAnalyticsDestination): () => void {
  return getAnalytics()?.addDestination(destination) ?? (() => {});
}

export function getAnalytics(): StorefrontAnalytics | null {
  if (typeof window === "undefined") return null;
  if (analytics) return analytics;
  analytics = window.Shopify?.analytics ?? null;
  return analytics;
}
