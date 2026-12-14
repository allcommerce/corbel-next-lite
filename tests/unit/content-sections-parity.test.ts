import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ImageWithText } from "@/components/sections/image-with-text";
import type { ImageWithTextSection, SectionFrame } from "@/lib/sections/types";

const FRAME: SectionFrame = {
  eyebrow: "",
  heading: "",
  headerAlignment: "center",
  id: "frame",
  paddingBottom: 96,
  paddingTop: 96,
  scheme: "scheme-1",
  subheading: "",
};

const render = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element);

describe("about story rows (B2)", () => {
  const story = (id: string): ImageWithTextSection => ({
    ...FRAME,
    button: null,
    buttonStyle: "outline",
    heading: "Founded",
    id,
    image: null,
    imagePosition: "left",
    imageRatio: "portrait",
    imageWidth: "equal",
    text: "Copy",
    type: "image-with-text",
  });

  it("marks portrait rows so consecutive rows sit 48px apart", () => {
    const html = render(createElement(ImageWithText, { section: story("a") }));
    expect(html).toContain('data-slot="story-row"');
    expect(html).toContain("[[data-slot=story-row]+&amp;]:pt-12");
    expect(html).toContain("[&amp;:has(+[data-slot=story-row])]:pb-0");
  });
});
