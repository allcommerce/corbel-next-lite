import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "components/nav/desktop-menu.tsx"), "utf8");

describe("desktop menu panel", () => {
  // A transitioned visibility is still hidden at progress 0, so focus() into a just-opened panel was dropped.
  it("leaves visibility out of the opening transition so keyboard focus can enter the panel", () => {
    const panel = source.split("\n").find((line) => line.includes("invisible absolute top-full"));
    expect(panel).toContain("data-[open=true]:transition-[opacity,translate]");
  });

  it("renders top-level items as links to their pages", () => {
    expect(source).not.toMatch(/<button[\s\S]{0,80}aria-controls=\{panelId\}/);
    expect(source).toMatch(/<MenuLink\s+aria-controls=\{panelId\}/);
  });
});
