import { isValidElement } from "react";
import { describe, expect, it } from "vitest";

import { linkEmails } from "@/components/sections/rich-text";

const links = (text: string) =>
  linkEmails(text)
    .filter(isValidElement)
    .map((node) => (node.props as { href: string }).href);

describe("rich text email links", () => {
  it("links every address in a paragraph", () => {
    expect(links("Write to studio@corbel.example.com or trade@corbel.co.uk.")).toEqual([
      "mailto:studio@corbel.example.com",
      "mailto:trade@corbel.co.uk",
    ]);
  });

  it("stays linear on long address-like text without a domain dot", () => {
    const text = `user@${"a-b-".repeat(5000)}! and x@y${".".repeat(20000)}`;
    const start = performance.now();
    expect(links(text)).toEqual([]);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
