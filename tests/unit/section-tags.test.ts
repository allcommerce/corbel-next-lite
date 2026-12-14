import { describe, expect, it } from "vitest";

import { getSectionCommerceTags } from "@/lib/sections";
import type { SectionPage } from "@/lib/sections/types";

describe("getSectionCommerceTags", () => {
  it("tags every embedded product and collection once", () => {
    const page = {
      handle: "home",
      sections: [
        {
          hotspots: [
            { id: "1", product: { handle: "paper-pendant" }, x: 1, y: 1 },
            { id: "2", product: { handle: "paper-pendant" }, x: 2, y: 2 },
          ],
          type: "hotspot",
        },
        { collections: [{ handle: "seating" }, { handle: "tables" }], type: "collection-grid" },
        { type: "rich-text" },
      ],
    } as unknown as SectionPage;
    expect(getSectionCommerceTags(page)).toEqual([
      "collection-handle-seating",
      "collection-handle-tables",
      "product-handle-paper-pendant",
    ]);
  });
});
