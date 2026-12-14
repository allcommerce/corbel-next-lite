import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PaymentIcons } from "@/components/footer/payment-icons";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments";
import type { PaymentMethod, PaymentMethodId } from "@/lib/payments/types";

const ALL = Object.entries(PAYMENT_METHOD_LABELS).map(([id, label]) => ({
  id: id as PaymentMethodId,
  label,
}));
const render = (methods: PaymentMethod[]) =>
  renderToStaticMarkup(createElement(PaymentIcons, { methods }));

describe("footer payment icons", () => {
  it("is Liquid's .footer__payment: a labelled group, 8px apart, centred and flush end from 768px", () => {
    const html = render(ALL.slice(0, 2));
    const group = html.match(/^<div([^>]*)>/)?.[1] ?? "";
    expect(group).toContain('role="group"');
    expect(group).toContain('aria-label="Payment methods"');
    const classes = group.match(/class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(classes).toEqual(
      expect.arrayContaining(["flex", "flex-wrap", "gap-2", "justify-center", "md:justify-end"]),
    );
  });

  it("draws each mark 38x24 as a named image, in Shopify's order", () => {
    const html = render(ALL);
    const marks = [...html.matchAll(/<svg([^>]*)>/g)].map((match) => match[1]);
    expect(marks).toHaveLength(ALL.length);
    for (const [index, attributes] of marks.entries()) {
      expect(attributes).toContain('role="img"');
      expect(attributes).toContain(`aria-label="${ALL[index]?.label}"`);
      expect(attributes).toMatch(/class="[^"]*\bh-6 w-9\.5\b/);
    }
  });

  it("uses Shopify's payment_type_svg_tag artwork, not simplified wordmarks", () => {
    const html = render(ALL);
    expect(html).toContain('fill="#142FBD"');
    expect(html).toContain('viewBox="0 0 165.521 105.965"');
    expect(html).not.toContain("<text");
  });

  it("resolves every gradient it references", () => {
    const html = render(ALL);
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
    const refs = [...html.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) expect(ids).toContain(ref);
  });

  it("renders nothing when Shopify confirms no method", () => {
    expect(render([])).toBe("");
  });
});

describe("footer bottom row", () => {
  const footer = readFileSync(join(process.cwd(), "components/footer/index.tsx"), "utf8");
  const row = footer.slice(footer.indexOf('data-slot="footer-copyright"') - 200);

  it("wraps Powered by Shopify under the copyright with Liquid's 16px paragraph margin, flush start from 768px", () => {
    const copyright = row.match(/<div\s+className="([^"]*)"\s+data-slot="footer-copyright"/)?.[1];
    expect(copyright?.split(" ")).toEqual([
      "flex",
      "flex-wrap",
      "justify-center",
      "gap-x-4",
      "md:justify-start",
    ]);
    expect(row).toMatch(/<p className=\{cn\(BOTTOM_TEXT, "pb-4"\)\}>\{copyright\}<\/p>/);
  });
});

describe("footer stack from 768px", () => {
  const footer = readFileSync(join(process.cwd(), "components/footer/index.tsx"), "utf8");

  it("leaves Liquid's 60px (1.5 × the 40px column gap) between the columns and the rule", () => {
    expect(footer).toContain('<Sections className="gap-8 md:gap-15">');
  });
});
