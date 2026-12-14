import { describe, expect, it } from "vitest";

import { lightboxSlides, stepSlide, uniqueImages } from "@/lib/media";

const image = (name: string) => ({ altText: name, height: 800, url: `/${name}.jpg`, width: 800 });
const gallery = [image("a"), image("b"), image("c")];

describe("lightboxSlides", () => {
  it("opens the whole gallery at the clicked image", () => {
    expect(lightboxSlides(gallery, image("b"))).toEqual({ images: gallery, index: 1 });
  });

  it("puts an image the gallery lacks, such as a variant's own, in front", () => {
    expect(lightboxSlides(gallery, image("variant"))).toEqual({
      images: [image("variant"), ...gallery],
      index: 0,
    });
  });
});

describe("stepSlide", () => {
  it("moves one slide either way", () => {
    expect(stepSlide(0, 1, 3)).toBe(1);
    expect(stepSlide(2, -1, 3)).toBe(1);
  });

  it("wraps around both ends", () => {
    expect(stepSlide(2, 1, 3)).toBe(0);
    expect(stepSlide(0, -1, 3)).toBe(2);
  });

  it("stays put with a single slide", () => {
    expect(stepSlide(0, 1, 1)).toBe(0);
    expect(stepSlide(0, -1, 1)).toBe(0);
  });
});

describe("uniqueImages", () => {
  it("keeps each image once, in first-seen order", () => {
    expect(uniqueImages([image("a"), image("b"), image("a"), image("c")])).toEqual(gallery);
  });
});
