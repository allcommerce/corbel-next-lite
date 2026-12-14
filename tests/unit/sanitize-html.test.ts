import { describe, expect, it } from "vitest";

import { sanitizeShopifyHtml } from "@/lib/shopify/html/server";

describe("sanitizeShopifyHtml", () => {
  it("keeps rich-text markup", () => {
    const html =
      '<h2>Care</h2><p>Wipe with a <strong>dry</strong> cloth. <a href="/pages/care">More</a></p><ul><li>Oak</li></ul>';
    const sanitized = sanitizeShopifyHtml(html);
    for (const fragment of [
      "<h2>Care</h2>",
      "<strong>dry</strong>",
      'href="/pages/care"',
      "<li>Oak</li>",
    ]) {
      expect(sanitized).toContain(fragment);
    }
  });

  it("drops scripts, event handlers, and javascript: links", () => {
    const sanitized = sanitizeShopifyHtml(
      '<p onclick="steal()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>',
    );
    expect(sanitized).toContain("Hi");
    expect(sanitized).not.toMatch(/<script|alert|onclick|javascript:/i);
  });

  it("balances misnested and unclosed markup like the sanitize-html version did", () => {
    expect(sanitizeShopifyHtml("<div><p><strong>bold</p> after</div><p>next</p>")).toBe(
      "<div><p><strong>bold</strong></p> after</div><p>next</p>",
    );
    expect(sanitizeShopifyHtml("<ul><li>one<li>two</ul><span>tail")).toBe(
      "<ul><li>one</li><li>two</li></ul><span>tail</span>",
    );
    expect(sanitizeShopifyHtml("<div><iframe></iframe><p>inside</p></div>")).toBe(
      "<div><p>inside</p></div>",
    );
  });
});
