import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { shopConfig } from "@/lib/config";
import { DEFAULT_COPYRIGHT, footerColumnLink, formatCopyright } from "@/lib/footer";
import { paymentMethodsOrShopifyDefault } from "@/lib/payments";
import { FOOTER_TYPE, toFooterSettings } from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
} from "@/lib/shopify/transforms/sections/types";

function field(key: string, value: string | null): ShopifySectionField {
  return { key, reference: null, references: null, value };
}

function footer(fields: ShopifySectionField[]): ShopifySectionMetaobject {
  return { fields, handle: "footer", id: "gid://shopify/Metaobject/footer", type: FOOTER_TYPE };
}

describe("toFooterSettings", () => {
  it("maps the brand text, newsletter switch, visit column and copyright", () => {
    expect(
      toFooterSettings(
        footer([
          field("description", " Sculptural furniture. "),
          field("show_newsletter", "false"),
          field("visit_heading", "Visit us"),
          field(
            "visit_text",
            "Corbel studio\n\n  Haggerston, London E2 \r\nWed – Sat, 11:00 – 18:00",
          ),
          field("visit_link_label", "Book a studio visit"),
          field("visit_link_url", "/pages/contact"),
          field("copyright_text", "© {year} Corbel. All rights reserved"),
        ]),
      ),
    ).toEqual({
      copyright: "© {year} Corbel. All rights reserved",
      description: "Sculptural furniture.",
      showNewsletter: false,
      visit: {
        heading: "Visit us",
        lines: ["Corbel studio", "Haggerston, London E2", "Wed – Sat, 11:00 – 18:00"],
        link: { href: "/pages/contact", label: "Book a studio visit" },
      },
    });
  });

  it("falls back to a shown newsletter and the default copyright", () => {
    expect(toFooterSettings(footer([]))).toEqual({
      copyright: DEFAULT_COPYRIGHT,
      description: "",
      showNewsletter: true,
      visit: null,
    });
  });

  it("drops a visit link without a label or with an unsafe URL", () => {
    const visit = (label: string, url: string) =>
      toFooterSettings(
        footer([
          field("visit_heading", "Visit us"),
          field("visit_link_label", label),
          field("visit_link_url", url),
        ]),
      ).visit;
    expect(visit("", "/pages/contact")?.link).toBeNull();
    expect(visit("Book", "javascript:alert(1)")?.link).toBeNull();
    expect(visit("Book", "/pages/contact")?.heading).toBe("Visit us");
  });
});

describe("formatCopyright", () => {
  it("fills in the year and shop name wherever they appear", () => {
    expect(formatCopyright(DEFAULT_COPYRIGHT, { shop: "Corbel", year: 2026 })).toBe(
      "© 2026 Corbel. All rights reserved.",
    );
    expect(formatCopyright("{shop} {year}–{year}", { shop: "Corbel", year: 2027 })).toBe(
      "Corbel 2027–2027",
    );
  });

  it("leaves text without placeholders as written", () => {
    expect(formatCopyright("© Corbel Ltd", { shop: "Corbel", year: 2026 })).toBe("© Corbel Ltd");
  });
});

describe("payment marks", () => {
  it("shows the store's methods when Shopify reports any", () => {
    const methods = [{ id: "visa" as const, label: "Visa" }];
    expect(paymentMethodsOrShopifyDefault(methods)).toEqual(methods);
  });

  it("shows Shopify's own default marks, as Liquid's shop.enabled_payment_types, while the store reports none", () => {
    expect(paymentMethodsOrShopifyDefault([]).map((method) => method.id)).toEqual([
      "visa",
      "mastercard",
      "american-express",
      "paypal",
      "diners-club",
      "discover",
    ]);
  });

  it("is not a merchant setting", () => {
    expect("paymentMethods" in shopConfig.footer).toBe(false);
  });
});

describe("footer colour scheme", () => {
  it("uses a scheme that corbel-theme.css defines, Liquid's warm light scheme-4", () => {
    const css = readFileSync("app/corbel-theme.css", "utf8");
    const block = css.match(
      new RegExp(`\\[data-scheme="${shopConfig.footer.colorScheme}"\\] \\{[^}]*\\}`),
    )?.[0];
    expect(shopConfig.footer.colorScheme).toBe("scheme-4");
    expect(block).toContain("--background: #f4f4f2;");
  });

  it("leaves the mobile tab-bar spacer in the page colour, as Liquid's body padding", () => {
    const source = readFileSync("components/nav/mobile-bottom-nav.tsx", "utf8");
    const spacer = source.match(/<div\s+aria-hidden[^>]*\/>/)?.[0] ?? "";
    expect(spacer).toContain("h-[calc(4rem+env(safe-area-inset-bottom,0px))]");
    expect(spacer).not.toContain("data-scheme");
    expect(spacer).not.toMatch(/bg-/);
  });
});

describe("footerColumnLink", () => {
  const leaf = (url: string) => ({ id: url, image: null, items: [], title: url, url });
  const column = (url: string, items = [leaf("/collections/seating")]) => ({
    id: "shop",
    image: null,
    items,
    title: "Shop",
    url,
  });

  it("repeats a linked heading that the accordion turns into a toggle", () => {
    expect(footerColumnLink(column("/collections/all"))).toBe("/collections/all");
  });

  it("adds nothing for a plain heading or one a child already links to", () => {
    expect(footerColumnLink(column(""))).toBeNull();
    expect(footerColumnLink(column("#"))).toBeNull();
    expect(footerColumnLink(column("/collections/all", [leaf("/collections/all")]))).toBeNull();
  });
});

describe("footer newsletter", () => {
  it("asks for the email with Liquid's footer placeholder", () => {
    const footer = readFileSync("components/footer/index.tsx", "utf8");
    expect(footer).toMatch(/<NewsletterForm[^>]*placeholder="Enter your email"/);
  });
});

describe("footer ink", () => {
  const source = readFileSync("components/footer/index.tsx", "utf8");

  it("sets quiet footer text in the scheme's --scheme-text-muted, as Liquid's footer does", () => {
    expect(source).not.toContain("text-muted-foreground");
    expect(source).toMatch(/const BOTTOM_TEXT = "text-xs [^"]*text-muted-strong"/);
  });

  it("reads a phone accordion heading in the full text colour, as Liquid's .footer__heading--mobile", () => {
    expect(source).toMatch(
      /<summary[^>]*>\s*<span className=\{cn\(COLUMN_HEADING, "text-foreground"\)\}>/,
    );
  });
});
