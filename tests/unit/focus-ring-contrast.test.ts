import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const UI = join(process.cwd(), "components/ui");
const sources = readdirSync(UI)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => [file, readFileSync(join(UI, file), "utf8")] as const);

describe("focus indicators after Liquid's blue ring", () => {
  it("draws no half-strength ring, which falls under 3:1 on the light schemes", () => {
    for (const [file, source] of sources) expect(source, file).not.toMatch(/ring-ring\/50/);
  });

  it("keeps no invalid ring colour without a ring width", () => {
    for (const [file, source] of sources)
      expect(source, file).not.toMatch(/aria-invalid:ring-destructive/);
  });

  it("lets the input group own the focus indicator of its textarea", () => {
    const group = readFileSync(join(UI, "input-group.tsx"), "utf8");
    const textarea = group.slice(group.indexOf("function InputGroupTextarea"));
    expect(textarea.slice(0, textarea.indexOf("/>"))).toContain("outline-none");
  });
});
