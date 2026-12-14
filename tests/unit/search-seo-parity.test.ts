import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { showsFreeShippingBar } from "@/lib/cart";
import { hiddenCollectionHandles, isHiddenCollection } from "@/lib/collections";
import { isMissingCollection } from "@/lib/collections/request";
import { shopConfig } from "@/lib/config";
import {
  createVoiceSearch,
  showsSearchToolbar,
  speechRecognitionOf,
  speechTranscript,
} from "@/lib/search";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("search field voice search, as Liquid's data-search-mic", () => {
  const Recognition = () => {};

  it("uses the standard constructor, then the webkit-prefixed one", () => {
    expect(speechRecognitionOf({ SpeechRecognition: Recognition })).toBe(Recognition);
    expect(speechRecognitionOf({ webkitSpeechRecognition: Recognition })).toBe(Recognition);
  });

  it("finds nothing where the browser has no Web Speech API, so the mic stays hidden", () => {
    expect(speechRecognitionOf({})).toBeNull();
    expect(speechRecognitionOf({ SpeechRecognition: "nope" })).toBeNull();
  });

  it("reads the first alternative of the first result", () => {
    expect(speechTranscript([[{ transcript: " linen sofa " }]])).toBe("linen sofa");
    expect(speechTranscript([])).toBe("");
  });

  it("puts the mic and the clear button inside the field, between the input and Search", () => {
    const field = source("components/search/search-controls-client.tsx");
    expect(field).toContain('aria-label="Voice search"');
    expect(field).toContain('aria-label="Clear search"');
    expect(field).toContain("speechRecognitionOf(window)");
    const controls = source("components/search/search-controls.tsx");
    const form = controls.slice(controls.indexOf("<form"), controls.indexOf("</form>"));
    expect(form.indexOf("<SearchFieldInput")).toBeLessThan(form.indexOf('type="submit"'));
  });
});

describe("voice search sessions", () => {
  // A stand-in for SpeechRecognition that, like Chrome's, refuses start() once it has been started.
  function fakeRecognition() {
    const made: FakeRecognition[] = [];
    class FakeRecognition {
      interimResults = true;
      lang = "";
      listeners: Record<string, ((event: never) => void)[]> = {};
      maxAlternatives = 0;
      started = false;
      constructor() {
        made.push(this);
      }
      addEventListener(type: string, listener: (event: never) => void) {
        (this.listeners[type] ??= []).push(listener);
      }
      emit(type: string, event: unknown = {}) {
        for (const listener of this.listeners[type] ?? []) listener(event as never);
      }
      start() {
        if (this.started) throw new DOMException("already started", "InvalidStateError");
        this.started = true;
      }
    }
    return { FakeRecognition, made };
  }

  it("starts a fresh recognition for each session, so the mic works again after one ends", () => {
    const { FakeRecognition, made } = fakeRecognition();
    const heard: string[] = [];
    const listen = createVoiceSearch(FakeRecognition, "en", (text) => heard.push(text));
    listen();
    made[0].emit("result", { results: [[{ transcript: "oak table" }]] });
    made[0].emit("end");
    listen();
    expect(made).toHaveLength(2);
    expect(made[1].started).toBe(true);
    expect(made[1].lang).toBe("en");
    expect(made[1].interimResults).toBe(false);
    expect(heard).toEqual(["oak table"]);
  });

  it("starts again after an error, and ignores clicks while one is listening", () => {
    const { FakeRecognition, made } = fakeRecognition();
    const listen = createVoiceSearch(FakeRecognition, "en", () => {});
    listen();
    listen();
    expect(made).toHaveLength(1);
    made[0].emit("error");
    made[0].emit("end");
    listen();
    expect(made).toHaveLength(2);
    expect(made[1].started).toBe(true);
  });
});

describe("search field after a client-side search", () => {
  it("remounts per query, so Clear follows a popular term picked without typing", () => {
    const controls = source("components/search/search-controls.tsx");
    expect(controls).toMatch(/<SearchFieldInput defaultValue=\{query\} key=\{query\} \/>/);
  });

  it("hands focus to the field that replaces the cleared one", async () => {
    const { markRefocusAfterClear, takeRefocusAfterClear } = await import("@/lib/search");
    expect(takeRefocusAfterClear()).toBe(false);
    markRefocusAfterClear();
    expect(takeRefocusAfterClear()).toBe(true);
    expect(takeRefocusAfterClear()).toBe(false);

    const field = source("components/search/search-controls-client.tsx");
    expect(field).toMatch(/markRefocusAfterClear\(\);\s*router\.push\("\/search"\)/);
    expect(field).toMatch(/if \(takeRefocusAfterClear\(\)\) inputRef\.current\?\.focus\(\)/);
  });
});

describe("search result counts", () => {
  const page = source("app/[locale]/search/page.tsx");

  it("counts once, in the title: Liquid's search toolbar carries no count", () => {
    expect(page).not.toContain("SearchResultCount");
    expect(page).not.toContain('formatCount(total, "Item")');
    expect(page).toContain("resultCount={false}");
  });
});

describe("search toolbar, as Liquid's show_search_facets", () => {
  const facets = {
    filters: [
      {
        id: "f",
        label: "Colour",
        paramKey: "filter.v.option.colour",
        type: "list" as const,
        values: [],
      },
    ],
  };

  it("shows Filters and Sort only on the Products tab, and only when the search has filters", () => {
    expect(showsSearchToolbar("product", facets)).toBe(true);
    expect(showsSearchToolbar("product", { filters: [], priceRange: { max: 900, min: 0 } })).toBe(
      true,
    );
    expect(showsSearchToolbar("product", { filters: [] })).toBe(false);
    expect(showsSearchToolbar("all", facets)).toBe(false);
    expect(showsSearchToolbar("page", facets)).toBe(false);
  });

  it("renders the toolbar through that check, and its skeleton holds no toolbar", () => {
    const page = source("app/[locale]/search/page.tsx");
    expect(page).toContain(`showsSearchToolbar("product", facets)`);
    expect(page).not.toMatch(/<Browse\s/);
    expect(page).not.toContain("<BrowseFallback");
    expect(page).toContain("<BrowseResultsFallback");
  });
});

describe("hidden collections", () => {
  it("answer 404 from the proxy before streaming, though Shopify has them", async () => {
    shopConfig.collections.hiddenHandles.push("internal-source");
    const handles: string[] = [];
    const client = {
      graphql: async (_doc: unknown, { variables }: { variables: { handle: string } }) => {
        handles.push(variables.handle);
        return {
          data: { collection: { id: "gid://shopify/Collection/1" } },
          headers: new Headers(),
        };
      },
    };
    const request = (path: string) => new Request(`https://shop.test${path}`);
    // oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the existence lookup.
    expect(await isMissingCollection(request("/collections/internal-source"), client as any)).toBe(
      true,
    );
    // oxlint-disable-next-line typescript/no-explicit-any -- The fake answers only the existence lookup.
    expect(await isMissingCollection(request("/collections/seating"), client as any)).toBe(false);
    expect(handles).toEqual(["seating"]);
    shopConfig.collections.hiddenHandles.pop();
  });

  it("hide the handles the store config lists", () => {
    const { hiddenHandles } = shopConfig.collections;
    hiddenHandles.push("internal-source");
    try {
      expect(hiddenCollectionHandles()).toContain("internal-source");
      expect(isHiddenCollection("internal-source")).toBe(true);
      expect(isHiddenCollection("seating")).toBe(false);
    } finally {
      hiddenHandles.pop();
    }
  });

  it("have no page, while the cart still reads their products", () => {
    const server = source("lib/collections/server.ts");
    const getCollection = server.slice(
      server.indexOf("export async function getCollection("),
      server.indexOf("export async function getCollectionsListing("),
    );
    expect(getCollection).toContain("isHiddenCollection(params.handle)");
    const results = server.slice(server.indexOf("export async function getCollectionResults("));
    expect(results.slice(0, results.indexOf("\n}\n"))).not.toContain("isHiddenCollection");
  });

  it("stay out of the collections sitemap and /llms.txt", () => {
    expect(source("app/sitemap/[shard]/route.ts")).toContain("hiddenCollectionHandles()");
    expect(source("app/llms.txt/route.ts")).toContain("hiddenCollectionHandles()");
  });
});

describe("free shipping bar", () => {
  it("is off, as the Liquid demo's threshold is 0", () => {
    expect(showsFreeShippingBar(shopConfig.cart.freeShipping)).toBe(false);
  });

  it("needs a positive threshold as well as the switch, as Liquid's `threshold > 0`", () => {
    const on = { amount: 500, currencyCode: "USD", isEnabled: true };
    expect(showsFreeShippingBar(on)).toBe(true);
    expect(showsFreeShippingBar({ ...on, amount: 0 })).toBe(false);
    expect(showsFreeShippingBar({ ...on, isEnabled: false })).toBe(false);
  });

  it("is reserved by the skeleton exactly when the bar can show", () => {
    const page = source("components/cart/cart-page.tsx");
    const skeleton = page.slice(page.indexOf("export function CartPageSkeleton"));
    expect(skeleton).toContain("showsFreeShippingBar(shopConfig.cart.freeShipping)");
    expect(source("components/cart/cart-extras.tsx")).toContain(
      "showsFreeShippingBar(freeShipping)",
    );
  });
});
