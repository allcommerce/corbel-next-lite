import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const constant = (file: string, name: string) =>
  file
    .split("\n")
    .slice(file.split("\n").findIndex((line) => line.startsWith(`const ${name}`)))
    .slice(0, 3)
    .join(" ");

describe("footer type and rhythm from Liquid's component-footer.css", () => {
  const footer = source("components/footer/index.tsx");

  it("sets column headings at 0.1em tracking in the muted colour", () => {
    const heading = constant(footer, "COLUMN_HEADING");
    expect(heading).toContain("tracking-[0.1em]");
    expect(heading).toContain("text-muted-strong");
  });

  it("gives every menu link a 44px row, pointer or touch", () => {
    const leaf = constant(footer, "MENU_LEAF");
    expect(leaf).toContain("min-h-11");
    expect(leaf).not.toContain("pointer-fine:min-h-9");
  });

  it("groups cookie preferences and payments at the end of the bottom row", () => {
    const meta = footer.slice(footer.indexOf('data-slot="footer-meta"'));
    expect(meta).toContain("CookiePreferencesButton");
    expect(meta).toContain("<PaymentIcons");
  });
});
