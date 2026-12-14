"use client";

import { createProductComponents } from "@shopify/hydrogen/react";
import { useMemo, useState, useSyncExternalStore } from "react";

import type { ProductFormInput, RecentlyViewedProduct } from "./types";

export const { ProductProvider, useProduct, useProductForm } =
  createProductComponents<ProductFormInput>();

const RECENTLY_VIEWED_KEY = "template-recently-viewed-v1";
const RECENTLY_VIEWED_LIMIT = 4;

function readRecentlyViewedProducts(): RecentlyViewedProduct[] {
  return parseRecentlyViewedProducts(readRecentlyViewedRaw());
}

function parseRecentlyViewedProducts(raw: string | null): RecentlyViewedProduct[] {
  try {
    const stored: unknown = JSON.parse(raw ?? "null");
    return Array.isArray(stored)
      ? (stored as RecentlyViewedProduct[]).slice(0, RECENTLY_VIEWED_LIMIT)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewedProduct(product: RecentlyViewedProduct): void {
  try {
    const previous = readRecentlyViewedProducts().filter((item) => item.handle !== product.handle);
    localStorage.setItem(
      RECENTLY_VIEWED_KEY,
      JSON.stringify([product, ...previous].slice(0, RECENTLY_VIEWED_LIMIT)),
    );
  } catch {
    /* The overlay still works without browser storage. */
  }
}

// Re-read on each open: the overlay outlives navigation, so a product page may have recorded a view since last time.
export function useRecentlyViewedProducts(open: boolean): RecentlyViewedProduct[] {
  const [state, setState] = useState({ open: false, products: [] as RecentlyViewedProduct[] });
  if (state.open !== open) {
    setState({ open, products: open ? readRecentlyViewedProducts() : [] });
  }
  return state.products;
}

function readRecentlyViewedRaw(): string | null {
  try {
    return localStorage.getItem(RECENTLY_VIEWED_KEY);
  } catch {
    return null;
  }
}

function subscribeToStorage(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// The raw string is the snapshot so React compares a stable value; the server and hydration pass render nothing.
export function useStoredRecentlyViewedProducts(): RecentlyViewedProduct[] {
  const raw = useSyncExternalStore(subscribeToStorage, readRecentlyViewedRaw, () => null);
  return useMemo(() => parseRecentlyViewedProducts(raw), [raw]);
}
