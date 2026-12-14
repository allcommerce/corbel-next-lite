import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const toolbar = readFileSync(join(process.cwd(), "components/collections/toolbar.tsx"), "utf8");

describe("browse toolbar result count", () => {
  it("reserves its width so the streamed count does not move the controls beside it", () => {
    expect(toolbar).toMatch(/<p className="[^"]*min-w-\S+[^"]*">\s*\{resultCount\}/);
  });

  it("anchors sort and density to the end, so the count cannot push them", () => {
    const at = toolbar.indexOf("{sortSelect}");
    expect(toolbar.slice(toolbar.lastIndexOf("<div", at), at)).toContain("ms-auto");
  });
});
