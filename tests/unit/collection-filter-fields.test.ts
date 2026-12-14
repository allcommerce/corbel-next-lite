import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { inStockValue, isAvailabilityFilter, pricePlaceholders } from "@/lib/filters";
import type { Filter } from "@/lib/filters/types";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const client = read("components/collections/filters-client.tsx");

// Liquid's facet-filter-group: "From"/"To" over "$" boxes, placeholders 0 and the range top; no apply button.
describe("price filter", () => {
  it("shows 0 and the rounded-up range top as placeholders", () => {
    expect(pricePlaceholders({ max: 4199.5, min: 60 })).toEqual({ max: "4200", min: "0" });
    expect(pricePlaceholders({})).toEqual({ max: "", min: "0" });
  });

  it("labels the boxes From and To and applies on change, without an apply button", () => {
    expect(client).toContain('label="From"');
    expect(client).toContain('label="To"');
    expect(client).not.toContain('aria-label="Apply price"');
    expect(client).toContain("PRICE_APPLY_DELAY_MS");
    expect(client).toMatch(/onBlur=/);
  });
});

// Liquid draws the availability facet as one "In stock only" switch.
describe("availability filter", () => {
  const availability: Filter = {
    id: "filter.v.availability",
    label: "Availability",
    paramKey: "filter.v.availability",
    type: "list",
    values: [
      { count: 60, id: "a1", input: '{"available":true}', label: "In stock", value: "1" },
      { count: 2, id: "a0", input: '{"available":false}', label: "Out of stock", value: "0" },
    ],
  };

  it("finds the in-stock value", () => {
    expect(isAvailabilityFilter(availability)).toBe(true);
    expect(inStockValue(availability)?.id).toBe("a1");
    expect(isAvailabilityFilter({ ...availability, id: "filter.p.vendor" })).toBe(false);
  });

  it("renders it as a switch labelled In Stock Only", () => {
    expect(client).toContain("<Switch");
    expect(client).toContain("In Stock Only"); // locales/en.default.json filter_in_stock_only
  });
});

// Liquid component-collection.css .filter-price: label 4px over a 44px box with 16px sides, boxes 8px apart, 16px under them
// before the group's own 16px; .filter-sidebar__heading at the body leading; .filter-toggle-switch a plain text-sm row.
describe("filter sidebar metrics", () => {
  const layout = read("components/collections/collection-layout.tsx");
  const fn = (name: string) => {
    const at = client.indexOf(`function ${name}(`);
    return client.slice(at, client.indexOf("\n}\n", at));
  };

  it("sets the Filters heading at the body leading, 16px over the groups", () => {
    expect(layout).toMatch(/<h2\s+className="mb-4 [^"]*leading-\[1\.6\]/);
  });

  it("spaces the price boxes as Liquid's", () => {
    expect(client).toContain('<div className="grid grid-cols-2 gap-2 pb-4">');
    const field = fn("PriceField");
    expect(field).toContain('"grid min-w-0 gap-1"');
    expect(field).toContain("leading-[1.6]");
    expect(field).toMatch(
      /h-11 min-w-0 items-center gap-1 rounded-lg border border-input bg-transparent px-4/,
    );
  });

  it("draws the in-stock switch as a text row in the sidebar and a 44px row in the drawer", () => {
    const row = fn("InStockSwitch");
    expect(row).not.toContain("min-h-11");
    expect(row).toContain("leading-[1.6]");
    expect(row).toContain('data-slot="filter-option"');
  });
});
