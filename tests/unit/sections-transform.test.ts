import { describe, expect, it } from "vitest";

import { toEmbedUrl } from "@/components/sections/video-facade";
import type { HeroSection } from "@/lib/sections/types";
import {
  ANNOUNCEMENT_BAR_TYPE,
  HERO_SECTION_TYPE,
  HERO_SLIDE_TYPE,
  MEGA_MENU_TYPE,
  toAnnouncementBar,
  toMegaMenu,
  toHref,
  toSectionPage,
} from "@/lib/shopify/transforms/sections";
import type {
  ShopifySectionField,
  ShopifySectionMetaobject,
  ShopifySectionPage,
} from "@/lib/shopify/transforms/sections/types";

const IMAGE = { altText: "", height: 1600, url: "https://cdn.shopify.com/hero.jpg", width: 2400 };

function field(
  key: string,
  value: string | null,
  extra: Partial<ShopifySectionField> = {},
): ShopifySectionField {
  return { key, reference: null, references: null, value, ...extra };
}

function slide(id: string, fields: ShopifySectionField[]): ShopifySectionMetaobject {
  return { fields, handle: id, id: `gid://shopify/Metaobject/${id}`, type: HERO_SLIDE_TYPE };
}

function hero(
  fields: ShopifySectionField[],
  slides: ShopifySectionMetaobject[],
): ShopifySectionMetaobject {
  return {
    fields: [...fields, field("slides", null, { references: { nodes: slides } })],
    handle: "home-hero",
    id: "gid://shopify/Metaobject/hero",
    type: HERO_SECTION_TYPE,
  };
}

function heroes(raw: ShopifySectionPage): HeroSection[] {
  return toSectionPage(raw).sections.filter(
    (section): section is HeroSection => section.type === "hero",
  );
}

function page(sections: ShopifySectionMetaobject[]): ShopifySectionPage {
  return { handle: "home", sections: { references: { nodes: sections } } };
}

describe("toSectionPage", () => {
  it("keeps the transparent header only on a hero that is the first section", () => {
    const withText = [slide("s1", [field("heading", "Designed for living")])];
    const top = hero([field("overlay_header", "true")], withText);
    const lower = { ...hero([field("overlay_header", "true")], withText), id: "second" };
    expect(heroes(page([top, lower])).map((section) => section.overlayHeader)).toEqual([
      true,
      false,
    ]);
    expect(heroes(page([hero([], withText)]))[0].overlayHeader).toBe(false);
  });

  it("maps a hero metaobject with an image slide", () => {
    const result = toSectionPage(
      page([
        hero(
          [field("autoplay", "false"), field("transition", "slide"), field("height", "large")],
          [
            slide("s1", [
              field("heading", "Designed for living"),
              field("eyebrow", "Corbel Collection"),
              field("image", null, {
                reference: { __typename: "MediaImage" as const, image: IMAGE },
              }),
              field("button_label", "Shop"),
              field("button_link", "/collections/all"),
              field("content_position", "center-center"),
            ]),
          ],
        ),
      ]),
    );

    expect(result.sections).toHaveLength(1);
    const [section] = result.sections;
    if (section.type !== "hero") throw new Error(`expected hero, got ${section.type}`);
    expect(section).toMatchObject({
      autoplay: false,
      height: "large",
      transition: "slide",
      type: "hero",
    });
    expect(section.slides[0]).toMatchObject({
      buttons: [{ href: "/collections/all", label: "Shop" }],
      heading: "Designed for living",
      position: "center-center",
    });
    // Empty alt text falls back to the heading so the image is never unlabelled.
    expect(section.slides[0].media).toMatchObject({
      image: { altText: "Designed for living" },
      type: "image",
    });
  });

  it("falls back to defaults for missing or out-of-range settings", () => {
    const [section] = heroes(
      page([
        hero(
          [
            field("transition", "kenburns"),
            field("autoplay_interval", "99"),
            field("height", "huge"),
          ],
          [slide("s1", [field("heading", "Hi"), field("overlay_opacity", "-5")])],
        ),
      ]),
    );

    expect(section).toMatchObject({ autoplayInterval: 15, height: "medium", transition: "fade" });
    expect(section.slides[0].overlayOpacity).toBe(0);
  });

  it("prefers an uploaded video over an external URL and an image", () => {
    const [section] = heroes(
      page([
        hero(
          [],
          [
            slide("s1", [
              field("image", null, {
                reference: { __typename: "MediaImage" as const, image: IMAGE },
              }),
              field("video_external_url", "https://www.youtube.com/watch?v=abc"),
              field("video", null, {
                reference: {
                  __typename: "Video" as const,
                  previewImage: IMAGE,
                  sources: [{ mimeType: "video/mp4", url: "https://cdn.shopify.com/v.mp4" }],
                },
              }),
            ]),
          ],
        ),
      ]),
    );

    expect(section.slides[0].media.type).toBe("video");
  });

  it("lists mp4 sources before HLS", () => {
    const [section] = heroes(
      page([
        hero(
          [],
          [
            slide("s1", [
              field("video", null, {
                reference: {
                  __typename: "Video" as const,
                  previewImage: null,
                  sources: [
                    { mimeType: "application/x-mpegURL", url: "https://cdn.shopify.com/v.m3u8" },
                    { mimeType: "video/mp4", url: "https://cdn.shopify.com/v.mp4" },
                  ],
                },
              }),
            ]),
          ],
        ),
      ]),
    );

    const { media } = section.slides[0];
    expect(media.type === "video" && media.sources.map((s) => s.mimeType)).toEqual([
      "video/mp4",
      "application/x-mpegURL",
    ]);
  });

  it("drops empty slides and a hero left with none", () => {
    const result = toSectionPage(page([hero([], [slide("s1", [field("heading", "  ")])])]));
    expect(result.sections).toEqual([]);
  });

  it("skips section types this storefront does not know", () => {
    const unknown = { fields: [], handle: "x", id: "x", type: "corbel_section_from_the_future" };
    const result = toSectionPage(
      page([unknown, hero([], [slide("s1", [field("heading", "Hi")])])]),
    );
    expect(result.sections.map((section) => section.type)).toEqual(["hero"]);
  });

  it("ignores references that are not slides", () => {
    const stray = { ...slide("p1", [field("heading", "Product")]), type: "corbel_section_hero" };
    const [section] = heroes(page([hero([], [stray, slide("s1", [field("heading", "Real")])])]));
    expect(section.slides.map((s) => s.heading)).toEqual(["Real"]);
  });
});

describe("toHref", () => {
  it.each([
    ["/collections/all", "/collections/all"],
    ["https://example.com/a", "https://example.com/a"],
    ["javascript:alert(1)", null],
    ["//evil.example", null],
    ["shopify://collections/all", null],
    ["", null],
  ])("%s → %s", (input, expected) => {
    expect(toHref(input)).toBe(expected);
  });
});

describe("toEmbedUrl", () => {
  it.each([
    [
      "https://www.youtube.com/watch?v=_9VUPq3SxOc",
      "https://www.youtube-nocookie.com/embed/_9VUPq3SxOc?autoplay=1",
    ],
    ["https://youtu.be/abc", "https://www.youtube-nocookie.com/embed/abc?autoplay=1"],
    ["https://vimeo.com/123456", "https://player.vimeo.com/video/123456?autoplay=1"],
    ["https://example.com/video.mp4", null],
    ["not a url", null],
  ])("%s → %s", (input, expected) => {
    expect(toEmbedUrl(input)).toBe(expected);
  });
});

describe("toAnnouncementBar", () => {
  const bar = (fields: ShopifySectionField[]): ShopifySectionMetaobject => ({
    fields,
    handle: "announcement-bar",
    id: "gid://shopify/Metaobject/bar",
    type: ANNOUNCEMENT_BAR_TYPE,
  });

  it("maps messages, link, scheme, and a clamped rotation time", () => {
    expect(
      toAnnouncementBar(
        bar([
          field("messages", JSON.stringify([" Free delivery ", "", "Made to order"])),
          field("link", "/pages/shipping"),
          field("color_scheme", "scheme-3"),
          field("rotate_seconds", "60"),
        ]),
      ),
    ).toEqual({
      messages: [
        { href: "/pages/shipping", text: "Free delivery" },
        { href: "/pages/shipping", text: "Made to order" },
      ],
      rotateSeconds: 10,
      scheme: "scheme-3",
    });
  });

  it("gives each {text, link} message its own link and plain messages the shared one", () => {
    expect(
      toAnnouncementBar(
        bar([
          field(
            "messages",
            JSON.stringify([
              "Objects that soften the day",
              JSON.stringify({ link: "/collections/new-arrivals", text: "New arrivals" }),
              { link: "https://example.com/visit", text: " Visit us " },
              { text: "No link here" },
            ]),
          ),
          field("link", "/pages/shipping"),
        ]),
      )?.messages,
    ).toEqual([
      { href: "/pages/shipping", text: "Objects that soften the day" },
      { href: "/collections/new-arrivals", text: "New arrivals" },
      { href: "https://example.com/visit", text: "Visit us" },
      { href: null, text: "No link here" },
    ]);
  });

  it("keeps a message that only looks like JSON as text, and skips entries without text", () => {
    expect(
      toAnnouncementBar(
        bar([field("messages", JSON.stringify(["{Sale} starts Friday", "{}", { link: "/x" }, 4]))]),
      )?.messages,
    ).toEqual([{ href: null, text: "{Sale} starts Friday" }]);
  });

  it("hides the bar with no messages and drops unsafe links", () => {
    expect(toAnnouncementBar(bar([field("messages", "[]")]))).toBeNull();
    expect(toAnnouncementBar(bar([field("messages", "not json")]))).toBeNull();
    expect(
      toAnnouncementBar(bar([field("messages", '["Hi"]'), field("link", "javascript:alert(1)")]))
        ?.messages[0]?.href,
    ).toBeNull();
    expect(
      toAnnouncementBar(
        bar([field("messages", JSON.stringify([{ link: "javascript:alert(1)", text: "Hi" }]))]),
      )?.messages[0]?.href,
    ).toBeNull();
  });
});

describe("toMegaMenu", () => {
  const entry = (fields: ShopifySectionField[]): ShopifySectionMetaobject => ({
    fields,
    handle: "mega-collections",
    id: "gid://shopify/Metaobject/mega",
    type: MEGA_MENU_TYPE,
  });

  it("maps the promo, featured collection, and a clamped product count", () => {
    expect(
      toMegaMenu(
        entry([
          field("trigger", " Collections "),
          field("promo_image", "gid://shopify/MediaImage/1", {
            reference: { __typename: "MediaImage", image: IMAGE },
          }),
          field("image_ratio", "square"),
          field("heading", "Seating"),
          field("subheading", "Crafted for warmth and intention"),
          field("button_label", "Shop the collection"),
          field("link", "/collections/seating"),
          field("featured_collection", "gid://shopify/Collection/1", {
            reference: {
              __typename: "Collection",
              handle: "seating",
              id: "gid://shopify/Collection/1",
            },
          }),
          field("featured_count", "9"),
          field("show_thumbnails", "true"),
        ]),
      ),
    ).toEqual({
      buttonLabel: "Shop the collection",
      featuredCollection: "seating",
      featuredCount: 6,
      heading: "Seating",
      image: { ...IMAGE, altText: "Seating" },
      imageRatio: "square",
      link: "/collections/seating",
      showThumbnails: true,
      subheading: "Crafted for warmth and intention",
      trigger: "Collections",
    });
  });

  it("skips an entry without a trigger and falls back on unknown values", () => {
    expect(toMegaMenu(entry([field("heading", "Seating")]))).toBeNull();
    expect(
      toMegaMenu(
        entry([
          field("trigger", "Shop"),
          field("image_ratio", "panorama"),
          field("link", "javascript:alert(1)"),
        ]),
      ),
    ).toMatchObject({ featuredCount: 2, imageRatio: "banner", link: null });
  });

  it("reads every promo ratio, banner included, and falls back to banner", () => {
    for (const value of ["adapt", "banner", "landscape", "portrait", "square", "wide"]) {
      expect(
        toMegaMenu(entry([field("trigger", "Shop"), field("image_ratio", value)]))?.imageRatio,
      ).toBe(value);
    }
    expect(
      toMegaMenu(entry([field("trigger", "Shop"), field("image_ratio", "tall")]))?.imageRatio,
    ).toBe("banner");
  });
});
