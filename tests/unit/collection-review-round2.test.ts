import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ALL_PRODUCTS_DEFAULT_SORT,
  allProductsSort,
  browseSortValues,
  currentSortValue,
} from "@/lib/collections";
import type { SortValue } from "@/lib/collections/types";
import { syncPriceDrafts } from "@/lib/filters";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("syncPriceDrafts", () => {
  const drafts = { key: ":", max: "900", min: "100" };

  it("keeps the fields being typed when the applied price changed by the shopper's own commit", () => {
    expect(syncPriceDrafts(drafts, { key: "100:", max: "", min: "100" }, "100:")).toEqual({
      commitKey: null,
      drafts: { key: "100:", max: "900", min: "100" },
    });
  });

  it("takes the applied price when it changed elsewhere (URL, back/forward, Clear all)", () => {
    const applied = { key: "50:", max: "", min: "50" };
    expect(syncPriceDrafts(drafts, applied, null)).toEqual({ commitKey: null, drafts: applied });
    expect(syncPriceDrafts(drafts, applied, "100:")).toEqual({ commitKey: null, drafts: applied });
  });

  it("returns the same drafts and marker when nothing changed, so render does not loop", () => {
    const result = syncPriceDrafts(drafts, { key: ":", max: "", min: "" }, "100:");
    expect(result.drafts).toBe(drafts);
    expect(result.commitKey).toBe("100:");
  });

  it("restores a price from history after its own commit settled: min 100, Clear all, Back", () => {
    const committed = syncPriceDrafts(
      { key: ":", max: "", min: "100" },
      { key: "100:", max: "", min: "100" },
      "100:",
    );
    const cleared = syncPriceDrafts(
      committed.drafts,
      { key: ":", max: "", min: "" },
      committed.commitKey,
    );
    expect(cleared.drafts).toEqual({ key: ":", max: "", min: "" });
    const back = syncPriceDrafts(
      cleared.drafts,
      { key: "100:", max: "", min: "100" },
      cleared.commitKey,
    );
    expect(back.drafts).toEqual({ key: "100:", max: "", min: "100" });
  });

  it("is wired so an edit cancels a pending commit and a settled commit drops its marker", () => {
    const client = read("components/collections/filters-client.tsx");
    expect(client).toContain("syncPriceDrafts(priceInputs, applied, localCommitKey)");
    expect(client).toContain(
      "if (synced.commitKey !== localCommitKey) setLocalCommitKey(synced.commitKey);",
    );
    expect(client.match(/cancelPriceCommit\(\);\n\s*setPriceInputs/g)).toHaveLength(2);
  });
});

describe("hidden Featured on /collections/all", () => {
  it("shows and fetches ?sort_by=manual as the page's default A–Z", () => {
    expect(
      currentSortValue("manual", { defaultSort: ALL_PRODUCTS_DEFAULT_SORT, isFiltered: false }),
    ).toBe(ALL_PRODUCTS_DEFAULT_SORT);
    expect(currentSortValue("manual", { isFiltered: false })).toBe("manual");
    expect(allProductsSort("manual")).toBe(ALL_PRODUCTS_DEFAULT_SORT);
    expect(allProductsSort(undefined)).toBe(ALL_PRODUCTS_DEFAULT_SORT);
    expect(allProductsSort("price-ascending")).toBe("price-ascending");
    expect(read("lib/collections/server.ts")).toContain("sortKey: allProductsSort(sort)");
    expect(read("lib/collections/action.ts")).toContain("sortKey: allProductsSort(sort)");
  });
});

describe("browseSortValues", () => {
  it("leaves the caller's exclude list as it was", () => {
    const shared: SortValue[] = ["best-selling"];
    browseSortValues({
      defaultSort: ALL_PRODUCTS_DEFAULT_SORT,
      exclude: shared,
      isFiltered: false,
    });
    browseSortValues({
      defaultSort: ALL_PRODUCTS_DEFAULT_SORT,
      exclude: shared,
      isFiltered: false,
    });
    expect(shared).toEqual(["best-selling"]);
  });
});
