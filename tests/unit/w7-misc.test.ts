import { readFileSync } from "node:fs";

import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { linkEmails } from "@/components/sections/rich-text";

const read = (path: string) => readFileSync(path, "utf8");
const html = (text: string) =>
  renderToStaticMarkup(createElement(Fragment, null, linkEmails(text)));

// Liquid's trade page writes the address as <a href="mailto:…"> in the rich text body.
describe("rich text body addresses", () => {
  it("links an address in the text to mailto and keeps the punctuation outside", () => {
    expect(html("or write to trade@corbel.example, and we will")).toBe(
      'or write to <a class="underline decoration-muted-foreground decoration-1 underline-offset-3 transition-[color,text-decoration-color] hover:text-brand hover:decoration-current" href="mailto:trade@corbel.example">trade@corbel.example</a>, and we will',
    );
    expect(html("Write to a.b+c@x-y.co.uk.")).toContain(
      'href="mailto:a.b+c@x-y.co.uk">a.b+c@x-y.co.uk</a>.',
    );
  });

  it("leaves text without an address alone", () => {
    expect(html("No address here @ all.")).toBe("No address here @ all.");
  });
});

describe("small type details", () => {
  // Liquid's popular-search heading at line-height 1.2 and chips at the body 1.6 (40.4px tall).
  it("sets the popular search heading and chips at Liquid's line heights", () => {
    const search = read("components/search/search-no-results.tsx");
    expect(search).toContain("text-xs leading-[1.2] font-semibold tracking-[0.1em]");
    expect(search).toContain("px-4 py-2 text-sm leading-[1.6]");
  });
});
