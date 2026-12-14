import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SectionFrame } from "@/components/sections/section-frame";
import type { SectionFrame as Frame } from "@/lib/sections/types";

vi.mock("@/components/sections/render-sections", () => ({ RenderSections: () => null }));

type FrameProps = Parameters<typeof SectionFrame>[0];

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const FRAME: Frame = {
  eyebrow: "Find us",
  headerAlignment: "center",
  heading: "Our stores",
  id: "s",
  paddingBottom: 0,
  paddingTop: 0,
  scheme: "scheme-1",
  subheading: "Visit us in person.",
};

describe("section header and rich text", () => {
  it("keeps an h2 otherwise", () => {
    const html = renderToStaticMarkup(createElement(SectionFrame, { frame: FRAME } as FrameProps));
    expect(html).toMatch(/<h2[^>]*>Our stores<\/h2>/);
  });

  it("gives rich text CTAs the section heading and a filled button", () => {
    const richTextSource = source("components/sections/rich-text.tsx");
    expect(richTextSource).toContain("SECTION_HEADING");
    expect(richTextSource).toContain("bg-button");
    expect(richTextSource).not.toContain("border border-foreground");
  });
});
