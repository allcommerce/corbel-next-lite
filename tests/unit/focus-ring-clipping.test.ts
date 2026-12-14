import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("focus rings that would be clipped or masked", () => {
  it("draws the search field's icon and submit rings inside the overflow-hidden form", () => {
    const client = read("components/search/search-controls-client.tsx");
    const icon = client.slice(client.indexOf("ICON_BUTTON_CLASS_NAME ="));
    expect(icon.slice(0, icon.indexOf(";"))).toContain("focus-visible:-outline-offset-2");
    const controls = read("components/search/search-controls.tsx");
    expect(controls).toMatch(/type="submit"/);
    expect(controls).toContain("focus-visible:-outline-offset-4");
  });
});
